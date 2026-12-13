// The credential guard (D-150, workflow.md section 16, evaluation.md section 8).
//
// A detective control, not a hard boundary: it fails the suite when a workflow file breaks
// the credential rules. It reads every file under .github/ with the `yaml` parser.
//
// Rules (each violation names its rule):
//   token-scope      the staging token is referenced anywhere except the deploy-staging job
//                    of content-build.yml
//   token-form       in deploy-staging the token is only an `env` value of one step
//   secrets-scope    any `secrets.*` reference outside deploy-staging
//   secrets-dynamic  `secrets: inherit`, `secrets[...]` or `toJSON(secrets)` anywhere
//   id-token         any workflow or job that requests `id-token` (or `write-all`)
//   permissions      permissions missing at workflow level, or more than `contents: read`
//   pinned           an action not pinned to a full 40-character commit SHA
//   version-comment  a pinned action without a "# vX.Y.Z" comment on the same line
//   trigger          pull_request_target or workflow_run
//   deploy-shape     deploy-staging without the develop-push condition, the re-check step,
//                    `needs: build`, or with a checkout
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
const SECRET_REF = /\bsecrets\s*\.\s*([A-Za-z0-9_-]+)/g;
const DYNAMIC_SECRETS = /\bsecrets\s*\[|toJSON\(\s*secrets\b/;
const GOOGLE_PATTERN = /google|gcloud|workload[_-]?identity|\bgcp\b/i;
const PRODUCTION_PATTERN =
  /(^|\s)--prod(\s|=|$)|--(environment|target)[ =]production|vercel\s+promote/;
const PINNED = /^[\w.-]+\/[\w.-]+(\/[\w./-]+)?@[0-9a-f]{40}$/;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const asText = (value) => JSON.stringify(value ?? null);
const asList = (value) => (Array.isArray(value) ? value : value === undefined ? [] : [value]);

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

function checkSecretsInScope(file, scope, value, violations) {
  const text = asText(value);
  const allowedHere = file === DEPLOY_WORKFLOW && scope === DEPLOY_JOB;
  if (DYNAMIC_SECRETS.test(text)) {
    violations.push(`[secrets-dynamic] ${file} · ${scope}: dynamic access to the secrets context.`);
  }
  if (isObject(value) && value.secrets !== undefined) {
    violations.push(`[secrets-dynamic] ${file} · ${scope}: passes secrets to another workflow.`);
  }
  if (TOKEN_PATTERN.test(text) && !allowedHere) {
    violations.push(
      `[token-scope] ${file} · ${scope}: references a Vercel token; only ${DEPLOY_WORKFLOW} · ${DEPLOY_JOB} may.`,
    );
  }
  for (const match of text.matchAll(SECRET_REF)) {
    const name = match[1];
    if (!allowedHere) {
      violations.push(`[secrets-scope] ${file} · ${scope}: references secrets.${name}.`);
    } else if (name !== TOKEN_NAME) {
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
  const condition = String(job.if ?? '').replace(/[\s]/g, '');
  if (
    !condition.includes("github.event_name=='push'") ||
    !condition.includes("github.ref=='refs/heads/develop'")
  ) {
    violations.push(
      `[deploy-shape] ${where}: "if" must require github.event_name == 'push' and github.ref == 'refs/heads/develop'.`,
    );
  }
  const steps = asList(job.steps);
  const first = String(steps[0]?.run ?? '');
  if (!/GITHUB_EVENT_NAME/.test(first) || !/GITHUB_REF/.test(first) || !/develop/.test(first)) {
    violations.push(
      `[deploy-shape] ${where}: the first step must re-check GITHUB_EVENT_NAME and GITHUB_REF.`,
    );
  }
  const tokenSteps = [];
  for (const step of steps) {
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
    if (!envValues.some((value) => value.includes(`secrets.${TOKEN_NAME}`))) {
      violations.push(`[token-form] ${where}: the token must be passed as an "env" value.`);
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

  const lines = text.split('\n');
  for (const [name, job] of Object.entries(jobs)) {
    if (!isObject(job)) continue;
    const where = `${file} · ${name}`;
    checkPermissions(where, job.permissions, false, violations);
    checkSecretsInScope(file, name, job, violations);
    checkPinned(
      where,
      job.uses,
      lines.find((line) => line.includes(String(job.uses))),
      violations,
    );
    for (const step of asList(job.steps)) {
      if (!isObject(step) || step.uses === undefined) continue;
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
