// The credential guard (D-150, workflow.md section 16, evaluation.md section 8).
//
// A detective control, not a hard boundary: it fails the suite when a workflow file breaks
// the credential rules. It reads every file under .github/ with the `yaml` parser.
//
// Rules (each violation names its rule):
//   token-scope      the staging token is referenced anywhere except the deploy-staging job
//                    of content-build.yml
//   token-form       in deploy-staging the token is only an `env` value of one step (not
//                    job-level or workflow-level env)
//   secrets-scope    any `secrets.NAME` reference outside deploy-staging, or any NAME other
//                    than the staging token inside it
//   secrets-dynamic  any use of the secrets context as a whole, in any letter case:
//                    `secrets: inherit`, `secrets.*`, `secrets[...]`, `toJSON(secrets)`,
//                    a bare `secrets`
//   id-token         any workflow or job that requests `id-token` (or `write-all`)
//   permissions      permissions missing at workflow level, or more than `contents: read`
//   pinned           an action not pinned to a full 40-character commit SHA
//   version-comment  a pinned action without a "# vX.Y.Z" comment on the same line
//   trigger          pull_request_target or workflow_run
//   token-form       (also) the deploy step carries the token under the environment variable
//                    name VERCEL_TOKEN exactly, and no run: in deploy-staging contains a
//                    `--token` argument or the short flag `-t` (`-t`, `-t=...`, as a word)
//   deploy-shape     deploy-staging whose `if` isn't exactly the develop-push condition plus the
//                    two Vercel repository variables being set (D-154; the old condition without
//                    them is no longer accepted),
//                    whose first step isn't exactly the re-check (so the re-check is not first,
//                    or something runs before it), without `needs: build` or `permissions: {}`,
//                    or with a checkout
//   recheck-env      anything that could change what the re-check step reads or how it runs:
//                    (1) an `env` of any kind on the re-check step; (2) a `defaults:` key at
//                    workflow level of content-build.yml or on the deploy-staging job (a default
//                    shell or working-directory); (3) in the workflow-level env of any workflow
//                    and in deploy-staging's job env and every deploy-staging step env, an env
//                    name starting with GITHUB_ or RUNNER_ or naming a variable the re-check
//                    script reads (GITHUB_EVENT_NAME, GITHUB_REF); (4) in the workflow-level env
//                    of content-build.yml and in deploy-staging's job env and step envs, also
//                    BASH_ENV, ENV, PATH, NODE_OPTIONS, SHELLOPTS, BASHOPTS, PS4 and any LD_* or
//                    DYLD_* name. Names are matched in any letter case.
//   run-expression   a `${{ ... }}` expression in any step's `run:` that is not known safe. Only
//                    these are allowed: (1) expressions whose every context is in SAFE_RUN_CONTEXTS
//                    (values set by GitHub, the runner or the repository's own workflow
//                    definition, never text a user chooses: github.run_id, run_number,
//                    run_attempt, sha, event_name, repository, workflow, job; runner.os, arch,
//                    temp); function names, true/false/null, numbers and quoted strings may
//                    appear around them; (2) the exact expressions in
//                    KNOWN_RUN_EXPRESSIONS, which only ever evaluate to one of their own constant
//                    strings. Everything else is refused, notably github.head_ref, github.ref_name,
//                    github.event.* (titles, bodies, messages, refs, labels, names, emails),
//                    inputs.*, github.event.inputs.*, steps.*.outputs.*, needs.*.outputs.*, env.*,
//                    vars.*, a bare `github`, and any bracket access (github['head_ref']). The fix
//                    is to pass the value through `env:` and read "$NAME" in the script. Changing
//                    a known expression means changing this file on purpose. The scan is
//                    quote-aware: after each `${{` it skips single-quoted strings (with '' as an
//                    escaped quote) to find the real closing `}}`, so a `}}` inside a string does
//                    not end the expression early. An unbalanced quote or a missing closing `}}`
//                    is itself a violation.
//   environment      `environment:` on any job (D-150: no GitHub environments on Free), unless
//                    listed in ALLOWED_ENVIRONMENTS as "file · job" (the list is empty)
//   production       any production deploy flag
//   google           any Google, Workload Identity or gcloud reference
//
// Usage: node scripts/ci/check-workflow-credentials.mjs [github-folder]

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

export const DEPLOY_WORKFLOW = 'content-build.yml';
export const DEPLOY_JOB = 'deploy-staging';
const TOKEN_NAME = 'VERCEL_TOKEN_STAGING';

const TOKEN_PATTERN = /VERCEL_TOKEN/i;
// Every mention of the word "secrets", in any letter case. A mention that is not followed by
// ".NAME" (secrets.*, secrets[...], toJSON(secrets), a bare secrets, "secrets: inherit") is a
// whole-context access.
const SECRETS_WORD = /\bsecrets\b(?:\s*\.\s*([A-Za-z0-9_-]+))?/gi;
// The one accepted deploy condition, whitespace removed (D-154). The push and develop checks come
// first, and every later clause is an `&&`, so the variables can only narrow the condition. The
// job stays skipped until the owner sets both Vercel variables at M5.
const DEPLOY_CONDITION =
  "github.event_name=='push'&&github.ref=='refs/heads/develop'&&vars.VERCEL_ORG_ID!=''&&vars.VERCEL_PROJECT_ID!=''";
const RECHECK_SCRIPT = normalise(`
  if [ "$GITHUB_EVENT_NAME" != "push" ] || [ "$GITHUB_REF" != "refs/heads/develop" ]; then
    echo "Refusing to deploy: not a push to develop." >&2
    exit 1
  fi`);
const TOKEN_ENV_VALUE = `\${{secrets.${TOKEN_NAME}}}`;
const GOOGLE_PATTERN = /google|gcloud|workload[_-]?identity|\bgcp\b/i;
const PRODUCTION_PATTERN =
  /(^|\s)--prod(\s|=|$)|--(environment|target)[ =]production|vercel\s+promote/;
// Expressions allowed in `run:` (rule run-expression). See the header. Every context here is a value
// set by GitHub, the runner or the repository's own workflow definitions, not user-supplied text.
const SAFE_RUN_CONTEXTS = new Set([
  'github.run_id',
  'github.run_number',
  'github.run_attempt',
  'github.sha',
  'github.event_name',
  'github.repository',
  'github.workflow',
  'github.job',
  'runner.os',
  'runner.arch',
  'runner.temp',
]);
// Whole expressions (whitespace ignored) that can only produce their own constant strings.
const KNOWN_RUN_EXPRESSIONS = new Set([
  "github.ref=='refs/heads/develop'&&'--require-out'||''", // content-build.yml, the prebuilt step
]);
// Jobs allowed to declare `environment:`, as "file · job" (rule environment). None.
const ALLOWED_ENVIRONMENTS = [];
const RESERVED_ENV_NAME = /^(github_|runner_)/i;
// Names that change how a shell or Node starts, so they could neutralise the re-check step.
const SHELL_ENV_NAME = /^(bash_env|env|path|node_options|shellopts|bashopts|ps4|ld_.*|dyld_.*)$/i;
const SHORT_TOKEN_FLAG = /(^|\s)-t(\s|=|$)/;
const RECHECK_VARIABLES = [...RECHECK_SCRIPT.matchAll(/\$\{?([A-Za-z_][A-Za-z0-9_]*)/g)].map(
  (match) => match[1].toUpperCase(),
);
const PINNED = /^[\w.-]+\/[\w.-]+(\/[\w./-]+)?@[0-9a-f]{40}$/;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const asText = (value) => JSON.stringify(value ?? null);
const asList = (value) => (Array.isArray(value) ? value : value === undefined ? [] : [value]);

function normalise(text) {
  return String(text).trim().replace(/\s+/g, ' ');
}

function triggerNames(on) {
  if (typeof on === 'string') return [on];
  if (Array.isArray(on)) return on;
  if (isObject(on)) return Object.keys(on);
  return [];
}

function checkPermissions(where, permissions, required, violations) {
  if (permissions === undefined) {
    if (required) violations.push(`[permissions] ${where}: permissions are not declared.`);
    return;
  }
  if (typeof permissions === 'string') {
    if (permissions === 'write-all') {
      violations.push(`[id-token] ${where}: "write-all" includes id-token: write.`);
    }
    violations.push(
      `[permissions] ${where}: "${permissions}" is not allowed; use "contents: read" only.`,
    );
    return;
  }
  if (!isObject(permissions)) {
    violations.push(`[permissions] ${where}: permissions must be a mapping.`);
    return;
  }
  for (const [scope, level] of Object.entries(permissions)) {
    if (scope === 'id-token' && level !== 'none') {
      violations.push(`[id-token] ${where}: requests id-token: ${level}.`);
    } else if (
      scope !== 'id-token' &&
      !(scope === 'contents' && level === 'read') &&
      level !== 'none'
    ) {
      violations.push(
        `[permissions] ${where}: "${scope}: ${level}" is not allowed (only contents: read).`,
      );
    }
  }
}

function checkPinned(where, uses, line, violations) {
  if (typeof uses !== 'string') return;
  if (uses.startsWith('./')) return; // a local action runs the repository's own reviewed code
  if (!PINNED.test(uses)) {
    violations.push(
      `[pinned] ${where}: "${uses}" is not pinned to a full 40-character commit SHA.`,
    );
  } else if (line !== undefined && !/#\s*v\d/.test(line)) {
    violations.push(`[version-comment] ${where}: "${uses}" has no "# vX.Y.Z" comment.`);
  }
  if (GOOGLE_PATTERN.test(uses)) {
    violations.push(`[google] ${where}: "${uses}" is a Google action.`);
  }
}

/** Why an expression (the text between `${{` and `}}`) is not allowed in `run:`; empty when it is. */
function unsafeExpressionReasons(expression) {
  const compact = expression.replace(/\s/g, '').toLowerCase();
  if (KNOWN_RUN_EXPRESSIONS.has(compact)) return [];
  // Quoted strings are constants. Blank them out so their contents are not read as contexts.
  const code = expression.replace(/'(?:[^']|'')*'/g, "''").toLowerCase();
  if (code.includes('[')) return ['uses bracket access'];
  const reasons = [];
  // `github . head_ref` is the same context as `github.head_ref`.
  const joined = code.replace(/\s*\.\s*/g, '.');
  for (const match of joined.matchAll(/[a-z_][\w-]*(?:\.[\w*-]+)*(?!\w)/g)) {
    const token = match[0];
    const next = joined.slice(match.index + token.length).trimStart()[0];
    if (next === '(') continue; // a function name: its arguments are checked on their own
    if (['true', 'false', 'null', 'nan', 'infinity'].includes(token)) continue;
    if (!SAFE_RUN_CONTEXTS.has(token)) reasons.push(token);
  }
  return reasons;
}

/**
 * Finds each `${{ ... }}` in a script, quote-aware: single-quoted strings (with '' as an escaped
 * quote) are skipped, so a "}}" inside a string does not close the expression. Returns the
 * expression texts and any problems (an unbalanced quote or a missing closing "}}").
 */
function scanExpressions(run) {
  const expressions = [];
  const problems = [];
  let start = run.indexOf('${{');
  while (start !== -1) {
    let i = start + 3;
    let closed = false;
    while (i < run.length) {
      if (run[i] === "'") {
        i += 1;
        let ended = false;
        while (i < run.length) {
          if (run[i] === "'" && run[i + 1] === "'") i += 2;
          else if (run[i] === "'") {
            ended = true;
            i += 1;
            break;
          } else i += 1;
        }
        if (!ended) {
          problems.push('has an unbalanced quote');
          return { expressions, problems };
        }
      } else if (run[i] === '}' && run[i + 1] === '}') {
        expressions.push(run.slice(start + 3, i));
        i += 2;
        closed = true;
        break;
      } else i += 1;
    }
    if (!closed) {
      problems.push('has no closing "}}"');
      return { expressions, problems };
    }
    start = run.indexOf('${{', i);
  }
  return { expressions, problems };
}

/** Rule run-expression: only known-safe expressions inside a step's `run:`. */
function checkRunExpressions(where, step, violations) {
  if (typeof step.run !== 'string') return;
  const { expressions, problems } = scanExpressions(step.run);
  for (const problem of problems) {
    violations.push(`[run-expression] ${where}: a "\${{" in run: ${problem}.`);
  }
  for (const expression of expressions) {
    const reasons = unsafeExpressionReasons(expression);
    if (reasons.length > 0) {
      violations.push(
        `[run-expression] ${where}: run: contains \${{${expression.trimEnd()} }} (${reasons.join(', ')} is not a known-safe context); pass it through env: and use "$NAME".`,
      );
    }
  }
}

/**
 * Rule recheck-env: an env block that sets GITHUB_*, RUNNER_* or a variable the re-check reads.
 * With `shellNames`, also the names that change how a shell or Node starts (BASH_ENV, PATH, ...).
 */
function checkReservedEnv(where, label, env, violations, shellNames) {
  if (!isObject(env)) return;
  for (const name of Object.keys(env)) {
    if (RESERVED_ENV_NAME.test(name) || RECHECK_VARIABLES.includes(name.toUpperCase())) {
      violations.push(
        `[recheck-env] ${where}: ${label} sets ${name}, which the re-check step or the runner relies on.`,
      );
    } else if (shellNames && SHELL_ENV_NAME.test(name)) {
      violations.push(
        `[recheck-env] ${where}: ${label} sets ${name}, which changes how the re-check step's shell or Node starts.`,
      );
    }
  }
}

function checkSecretsInScope(file, scope, value, violations) {
  const text = asText(value);
  const allowedHere = file === DEPLOY_WORKFLOW && scope === DEPLOY_JOB;
  if (TOKEN_PATTERN.test(text) && !allowedHere) {
    violations.push(
      `[token-scope] ${file} · ${scope}: references a Vercel token; only ${DEPLOY_WORKFLOW} · ${DEPLOY_JOB} may.`,
    );
  }
  for (const match of text.matchAll(SECRETS_WORD)) {
    const name = match[1];
    if (name === undefined) {
      violations.push(
        `[secrets-dynamic] ${file} · ${scope}: uses the secrets context as a whole (secrets.*, secrets[...], toJSON(secrets), a bare secrets, or "secrets:").`,
      );
    } else if (!allowedHere) {
      violations.push(`[secrets-scope] ${file} · ${scope}: references secrets.${name}.`);
    } else if (name.toUpperCase() !== TOKEN_NAME) {
      violations.push(
        `[secrets-scope] ${file} · ${scope}: references secrets.${name}; only ${TOKEN_NAME} is allowed.`,
      );
    }
  }
}

function checkDeployJob(file, job, violations) {
  const where = `${file} · ${DEPLOY_JOB}`;
  if (!asList(job.needs).includes('build')) {
    violations.push(`[deploy-shape] ${where}: must declare "needs: build".`);
  }
  // Exactly the condition, ignoring whitespace and an optional ${{ }} wrapper. Anything added
  // (|| always(), || github.event_name == 'workflow_dispatch') is a violation.
  const condition = String(job.if ?? '')
    .replace(/\s/g, '')
    .replace(/^\$\{\{(.*)\}\}$/, '$1');
  if (condition !== DEPLOY_CONDITION) {
    violations.push(
      `[deploy-shape] ${where}: "if" must be exactly github.event_name == 'push' && github.ref == 'refs/heads/develop' && vars.VERCEL_ORG_ID != '' && vars.VERCEL_PROJECT_ID != '' (D-154).`,
    );
  }
  // The token may be an env value of the one deploy step only: never job-level or workflow-level.
  const jobLevel = { ...job, steps: undefined };
  if (asText(jobLevel).includes(TOKEN_NAME) || /\bsecrets\b/i.test(asText(jobLevel))) {
    violations.push(
      `[token-form] ${where}: the token or the secrets context appears outside the steps (job-level env?).`,
    );
  }
  if (!isObject(job.permissions) || Object.keys(job.permissions).length > 0) {
    violations.push(`[deploy-shape] ${where}: must declare "permissions: {}" (no token scopes).`);
  }
  const steps = asList(job.steps);
  const firstStep = steps[0] ?? {};
  if (
    normalise(firstStep.run ?? '') !== RECHECK_SCRIPT ||
    firstStep.if !== undefined ||
    firstStep['continue-on-error'] !== undefined ||
    firstStep.shell !== undefined
  ) {
    violations.push(
      `[deploy-shape] ${where}: the first step must be exactly the GITHUB_EVENT_NAME / GITHUB_REF re-check, with no "if", "continue-on-error" or "shell".`,
    );
  }
  if (firstStep.env !== undefined) {
    violations.push(
      `[recheck-env] ${where}: the re-check step must have no "env" (a changed PATH, BASH_ENV or GITHUB_* could defeat it).`,
    );
  }
  if (job.defaults !== undefined) {
    violations.push(
      `[recheck-env] ${where}: must not declare "defaults:" (a default shell or working-directory could neutralise the re-check).`,
    );
  }
  checkReservedEnv(where, 'job-level env', job.env, violations, true);
  const tokenSteps = [];
  for (const step of steps) {
    checkReservedEnv(where, `the env of "${step?.name ?? 'a step'}"`, step?.env, violations, true);
    const command = String(step?.run ?? '');
    if (/--token\b/.test(command) || SHORT_TOKEN_FLAG.test(command)) {
      violations.push(
        `[token-form] ${where}: a run: passes "--token" or "-t"; the token must reach the CLI only as the VERCEL_TOKEN environment variable.`,
      );
    }
    if (String(step?.uses ?? '').startsWith('actions/checkout')) {
      violations.push(`[deploy-shape] ${where}: must not check out the repository.`);
    }
    if (TOKEN_PATTERN.test(asText(step))) tokenSteps.push(step);
  }
  if (tokenSteps.length !== 1) {
    violations.push(
      `[token-form] ${where}: exactly one step must reference the token (found ${tokenSteps.length}).`,
    );
  }
  for (const step of tokenSteps) {
    const envValues = isObject(step.env) ? Object.values(step.env).map(String) : [];
    const withToken = envValues.filter((value) => /\bsecrets\b/i.test(value));
    if (withToken.length !== 1 || withToken[0]?.replace(/\s/g, '') !== TOKEN_ENV_VALUE) {
      violations.push(
        `[token-form] ${where}: the step's env must carry the token exactly as "\${{ secrets.${TOKEN_NAME} }}", once.`,
      );
    }
    if (!isObject(step.env) || step.env.VERCEL_TOKEN === undefined) {
      violations.push(
        `[token-form] ${where}: the token must be the environment variable VERCEL_TOKEN, which the Vercel CLI reads itself.`,
      );
    }
    const rest = { ...step, env: undefined };
    if (asText(rest).includes(TOKEN_NAME) || /\bsecrets\b/.test(asText(rest))) {
      violations.push(`[token-form] ${where}: the token must appear only under "env" of its step.`);
    }
  }
}

/** Checks one workflow file. Returns violation strings (empty when it passes). */
export function checkWorkflow(file, text) {
  const violations = [];
  let doc;
  try {
    doc = parse(text);
  } catch (error) {
    return [`[parse] ${file}: does not parse as YAML: ${error.message.split('\n')[0]}`];
  }
  if (!isObject(doc) || !isObject(doc.jobs)) {
    return [`[parse] ${file}: has no "jobs" mapping.`];
  }

  for (const name of triggerNames(doc.on)) {
    if (name === 'pull_request_target' || name === 'workflow_run') {
      violations.push(`[trigger] ${file}: uses the "${name}" trigger.`);
    }
  }

  checkPermissions(`${file} (workflow)`, doc.permissions, true, violations);

  const { jobs, ...workflowLevel } = doc;
  checkSecretsInScope(file, '(workflow level)', workflowLevel, violations);
  // A workflow-level env reaches every job, including the deploy job's re-check step.
  const deployFile = file === DEPLOY_WORKFLOW;
  checkReservedEnv(`${file} (workflow)`, 'workflow-level env', doc.env, violations, deployFile);
  if (deployFile && doc.defaults !== undefined) {
    violations.push(
      `[recheck-env] ${file} (workflow): must not declare "defaults:" (a default shell or working-directory could neutralise the deploy re-check).`,
    );
  }

  const lines = text.split('\n');
  for (const [name, job] of Object.entries(jobs)) {
    if (!isObject(job)) continue;
    const where = `${file} · ${name}`;
    checkPermissions(where, job.permissions, false, violations);
    checkSecretsInScope(file, name, job, violations);
    if ('environment' in job && !ALLOWED_ENVIRONMENTS.includes(`${file} · ${name}`)) {
      violations.push(
        `[environment] ${where}: declares "environment:"; GitHub environments are not used (D-150).`,
      );
    }
    checkPinned(
      where,
      job.uses,
      lines.find((line) => line.includes(String(job.uses))),
      violations,
    );
    for (const step of asList(job.steps)) {
      if (!isObject(step)) continue;
      checkRunExpressions(where, step, violations);
      if (step.uses === undefined) continue;
      const line = lines.find((candidate) => candidate.includes(`uses: ${step.uses}`));
      checkPinned(where, step.uses, line, violations);
    }
    if (name === DEPLOY_JOB && file === DEPLOY_WORKFLOW) checkDeployJob(file, job, violations);
  }

  const parsedText = asText(doc);
  if (GOOGLE_PATTERN.test(parsedText)) {
    violations.push(`[google] ${file}: mentions Google, Workload Identity or gcloud.`);
  }
  for (const step of Object.values(jobs).flatMap((job) => asList(job?.steps))) {
    if (PRODUCTION_PATTERN.test(String(step?.run ?? ''))) {
      violations.push(`[production] ${file}: a step uses a production deploy flag.`);
    }
  }
  return violations;
}

async function listYaml(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await listYaml(full)));
    else if (/\.ya?ml$/.test(entry.name)) found.push(full);
  }
  return found;
}

/** Checks every YAML file under a `.github` folder. Returns violation strings. */
export async function checkDirectory(githubDir) {
  const violations = [];
  const files = await listYaml(githubDir);
  const workflowDir = path.join(githubDir, 'workflows');
  let workflows = 0;
  for (const full of files.sort()) {
    const text = await readFile(full, 'utf8');
    if (path.dirname(full) === workflowDir) {
      workflows += 1;
      violations.push(...checkWorkflow(path.basename(full), text));
    } else {
      // Anything else in .github (a local action, issue forms) must not touch credentials.
      const rel = path.relative(githubDir, full);
      if (
        TOKEN_PATTERN.test(text) ||
        /\bsecrets\b/.test(text) ||
        /id-token/.test(text) ||
        GOOGLE_PATTERN.test(text)
      ) {
        violations.push(
          `[token-scope] ${rel}: a file outside .github/workflows mentions secrets, tokens, id-token or Google.`,
        );
      }
    }
  }
  if (workflows === 0) {
    violations.push(`[parse] ${githubDir}: no workflow files found, so nothing was checked.`);
  }
  return violations;
}

async function main() {
  const githubDir = path.resolve(process.argv[2] ?? '.github');
  const violations = await checkDirectory(githubDir);
  if (violations.length > 0) {
    console.error('Workflow credential guard failed:');
    for (const violation of violations) console.error(`  - ${violation}`);
    process.exit(1);
  }
  console.log('Workflow credential guard passed.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main().catch((error) => {
    console.error(
      `check-workflow-credentials: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exit(1);
  });
}
