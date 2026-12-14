import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  DEPLOY_JOB,
  DEPLOY_WORKFLOW,
  checkDirectory,
  checkWorkflow,
} from '../../../scripts/ci/check-workflow-credentials.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const githubDir = path.join(repoRoot, '.github');
const guardPath = path.join(repoRoot, 'scripts/ci/check-workflow-credentials.mjs');

const read = (name: string) => readFileSync(path.join(githubDir, 'workflows', name), 'utf8');
const build = read(DEPLOY_WORKFLOW);
const checks = read('checks.yml');

/** Replaces `from` with `to`, failing loudly if the real workflow no longer contains `from`. */
function seed(text: string, from: string, to: string): string {
  expect(text, `seed anchor not found: ${from}`).toContain(from);
  return text.replace(from, to);
}

// The deploy condition (D-154) and the one it replaced, which the guard no longer accepts.
const OLD_IF = "github.event_name == 'push' && github.ref == 'refs/heads/develop'";
const NEW_IF = `${OLD_IF} && vars.VERCEL_ORG_ID != '' && vars.VERCEL_PROJECT_ID != ''`;

const TOKEN_ENV = '${{ secrets.VERCEL_TOKEN_STAGING }}';
const PUBLISH_STEP = '        run: npm run publish\n';
const CHECKOUT = 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1';

describe('the guard on the real workflows', () => {
  it('passes', async () => {
    expect(await checkDirectory(githubDir)).toEqual([]);
  });

  it('passes from the command line', () => {
    const result = spawnSync(process.execPath, [guardPath, githubDir], { encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(0);
  });

  it('reads the real deploy job (names the guard depends on still exist)', () => {
    expect(build).toContain(`  ${DEPLOY_JOB}:`);
    expect(build).toContain('VERCEL_TOKEN_STAGING');
  });
});

describe('the guard allows what the rules permit', () => {
  const withRun = (expression: string) =>
    seed(build, '        run: npm ci\n', `        run: echo ${expression}\n`);

  it.each([
    '${{ github.run_id }}',
    '${{ github.sha }}',
    "${{ github.event_name == 'push' && 'yes' || 'no' }}",
    '${{ runner.temp }}',
    '${{ runner.OS }}-${{ github.run_attempt }}',
    "${{ format('{0}-{1}', github.run_id, github.run_number) }}",
    "${{ github.ref == 'refs/heads/develop' && '--require-out' || '' }}",
    "${{github.ref=='refs/heads/develop'&&'--require-out'||''}}",
  ])('a run: with %s', (expression) => {
    expect(checkWorkflow(DEPLOY_WORKFLOW, withRun(expression))).toEqual([]);
  });

  it.each([
    "${{ format('}}{0}', github.run_id) }}",
    "${{ format('it''s {0}', github.run_id) }}",
    "${{ format('{{0}}', github.sha) }}",
  ])('a quote-aware expression, %s', (expression) => {
    expect(checkWorkflow(DEPLOY_WORKFLOW, withRun(expression))).toEqual([]);
  });

  it('PATH in the env of a build-job step, and -t as part of another word', () => {
    const text = seed(
      build,
      '        run: npm ci\n',
      '        run: npm ci --no-fund --test-flag\n        env:\n          PATH: /tmp/x\n',
    );
    expect(checkWorkflow(DEPLOY_WORKFLOW, text)).toEqual([]);
  });

  it('a value passed through env: and read as "$NAME"', () => {
    const text = seed(
      build,
      '        run: npm ci\n',
      '        env:\n          TITLE: ${{ github.event.head_commit.message }}\n        run: echo "$TITLE"\n',
    );
    expect(checkWorkflow(DEPLOY_WORKFLOW, text)).toEqual([]);
  });

  it('an env name that merely contains GITHUB_ or RUNNER_ later in the name', () => {
    const text = seed(
      build,
      '        run: npm ci\n',
      '        run: npm ci\n        env:\n          MY_GITHUB_REF: x\n',
    );
    expect(checkWorkflow(DEPLOY_WORKFLOW, text)).toEqual([]);
  });
});

describe('the guard fails on a seeded violation', () => {
  const cases: Array<[string, string, string, string]> = [
    [
      'token-scope',
      'the token in the build job',
      DEPLOY_WORKFLOW,
      seed(build, PUBLISH_STEP, `${PUBLISH_STEP}        env:\n          LEAK: ${TOKEN_ENV}\n`),
    ],
    [
      'token-scope',
      'the token in checks.yml',
      'checks.yml',
      seed(
        checks,
        '        run: npm ci\n',
        `        run: npm ci\n        env:\n          LEAK: ${TOKEN_ENV}\n`,
      ),
    ],
    [
      'token-scope',
      'the token at workflow level',
      DEPLOY_WORKFLOW,
      seed(
        build,
        "env:\n  NEXT_TELEMETRY_DISABLED: '1'\n",
        `env:\n  NEXT_TELEMETRY_DISABLED: '1'\n  LEAK: ${TOKEN_ENV}\n`,
      ),
    ],
    [
      'token-scope',
      'a different Vercel token name in the build job',
      DEPLOY_WORKFLOW,
      seed(
        build,
        PUBLISH_STEP,
        `${PUBLISH_STEP}        env:\n          T: \${{ secrets.VERCEL_TOKEN_PRODUCTION }}\n`,
      ),
    ],
    [
      'secrets-scope',
      'GITHUB_TOKEN in the build job',
      DEPLOY_WORKFLOW,
      seed(
        build,
        PUBLISH_STEP,
        `${PUBLISH_STEP}        env:\n          T: \${{ secrets.GITHUB_TOKEN }}\n`,
      ),
    ],
    [
      'secrets-scope',
      'another secret in deploy-staging',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '          VERCEL_ORG_ID:',
        '          OTHER: ${{ secrets.OTHER }}\n          VERCEL_ORG_ID:',
      ),
    ],
    [
      'secrets-dynamic',
      'secrets: inherit',
      DEPLOY_WORKFLOW,
      seed(build, '  build:\n', '  build:\n    secrets: inherit\n'),
    ],
    [
      'secrets-dynamic',
      'toJSON(secrets)',
      DEPLOY_WORKFLOW,
      seed(
        build,
        PUBLISH_STEP,
        `${PUBLISH_STEP}        env:\n          ALL: \${{ toJSON(secrets) }}\n`,
      ),
    ],
    [
      'token-form',
      'the token in a run line instead of env',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '--prebuilt --environment=preview',
        `--prebuilt --token ${TOKEN_ENV} --environment=preview`,
      ),
    ],
    [
      'token-form',
      'the token in a second deploy step',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '      - name: Install the Vercel CLI\n',
        `      - name: Extra\n        run: echo hi\n        env:\n          T: ${TOKEN_ENV}\n      - name: Install the Vercel CLI\n`,
      ),
    ],
    [
      'id-token',
      'id-token: write at workflow level',
      'checks.yml',
      seed(
        checks,
        'permissions:\n  contents: read\n',
        'permissions:\n  contents: read\n  id-token: write\n',
      ),
    ],
    [
      'id-token',
      'id-token: write in a job',
      DEPLOY_WORKFLOW,
      seed(build, '  build:\n', '  build:\n    permissions:\n      id-token: write\n'),
    ],
    [
      'id-token',
      'write-all',
      'checks.yml',
      seed(checks, 'permissions:\n  contents: read\n', 'permissions: write-all\n'),
    ],
    [
      'pinned',
      'a tag instead of a SHA',
      'checks.yml',
      seed(checks, CHECKOUT, 'actions/checkout@v7'),
    ],
    [
      'pinned',
      'a short SHA',
      'checks.yml',
      seed(
        checks,
        'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
        'actions/checkout@3d3c42e',
      ),
    ],
    [
      'pinned',
      'a branch name',
      DEPLOY_WORKFLOW,
      seed(
        build,
        'actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333',
        'actions/download-artifact@main',
      ),
    ],
    ['pinned', 'a docker image', 'checks.yml', seed(checks, CHECKOUT, 'docker://alpine:3')],
    [
      'version-comment',
      'a pinned action without a version comment',
      'checks.yml',
      seed(checks, ' # v7.0.1', ''),
    ],
    [
      'permissions',
      'missing workflow permissions',
      'checks.yml',
      seed(checks, 'permissions:\n  contents: read\n', ''),
    ],
    [
      'permissions',
      'contents: write',
      'checks.yml',
      seed(checks, 'permissions:\n  contents: read\n', 'permissions:\n  contents: write\n'),
    ],
    [
      'permissions',
      'a job-level extra scope',
      DEPLOY_WORKFLOW,
      seed(build, '  build:\n', '  build:\n    permissions:\n      actions: write\n'),
    ],
    [
      'trigger',
      'pull_request_target',
      'checks.yml',
      seed(checks, 'on:\n  push:\n', 'on:\n  pull_request_target:\n  push:\n'),
    ],
    [
      'deploy-shape',
      'deploy-staging without the develop condition',
      DEPLOY_WORKFLOW,
      seed(build, NEW_IF, "github.event_name == 'push'"),
    ],
    [
      'deploy-shape',
      'deploy-staging with the old condition (no Vercel variable checks)',
      DEPLOY_WORKFLOW,
      seed(build, NEW_IF, OLD_IF),
    ],
    [
      'deploy-shape',
      'deploy-staging without needs: build',
      DEPLOY_WORKFLOW,
      seed(build, '    needs: build\n', ''),
    ],
    [
      'deploy-shape',
      'deploy-staging with a checkout',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '      # No checkout in this job',
        `      - uses: ${CHECKOUT}\n      # No checkout in this job`,
      ),
    ],
    [
      'deploy-shape',
      'deploy-staging without the re-check step first',
      DEPLOY_WORKFLOW,
      seed(build, 'GITHUB_EVENT_NAME', 'EVENT'),
    ],
    [
      'production',
      'a --prod deploy',
      DEPLOY_WORKFLOW,
      seed(build, '--prebuilt --environment=preview', '--prebuilt --prod'),
    ],
    [
      'production',
      'a production environment',
      DEPLOY_WORKFLOW,
      seed(build, '--environment=preview', '--environment=production'),
    ],
    [
      'google',
      'a Google action',
      'checks.yml',
      seed(
        checks,
        '      - name: Install dependencies\n',
        '      - uses: google-github-actions/auth@3d3c42e5aac5ba805825da76410c181273ba90b1 # v2.0.0\n      - name: Install dependencies\n',
      ),
    ],
    [
      'google',
      'a Google variable',
      'checks.yml',
      seed(
        checks,
        '        run: npm ci\n',
        '        run: npm ci\n        env:\n          X: ${{ vars.GOOGLE_PROJECT }}\n',
      ),
    ],
    // Whole-context access to secrets, in any letter case (review finding 2).
    ...(
      [
        ['secrets.*', '${{ secrets.* }}'],
        ['bare secrets', '${{ secrets }}'],
        ['toJSON(secrets)', '${{ toJSON(secrets) }}'],
        ['tojson(secrets), lower case', '${{ tojson(secrets) }}'],
        ['TOJSON(SECRETS), upper case', '${{ TOJSON(SECRETS) }}'],
        ['secrets with brackets', "${{ secrets['VERCEL_TOKEN_STAGING'] }}"],
        ['secrets with spaces before the bracket', '${{ secrets ["X"] }}'],
        ['Secrets, mixed case', '${{ Secrets }}'],
      ] as const
    ).flatMap(([label, expression]): Array<[string, string, string, string]> => [
      [
        'secrets-dynamic',
        `${label} in the build job`,
        DEPLOY_WORKFLOW,
        seed(build, PUBLISH_STEP, `${PUBLISH_STEP}        env:\n          ALL: ${expression}\n`),
      ],
      [
        'secrets-dynamic',
        `${label} in checks.yml`,
        'checks.yml',
        seed(
          checks,
          '        run: npm ci\n',
          `        run: npm ci\n        env:\n          ALL: ${expression}\n`,
        ),
      ],
      [
        'secrets-dynamic',
        `${label} in deploy-staging`,
        DEPLOY_WORKFLOW,
        seed(
          build,
          '          VERCEL_ORG_ID:',
          `          ALL: ${expression}\n          VERCEL_ORG_ID:`,
        ),
      ],
    ]),
    [
      'secrets-dynamic',
      'a with-input carrying the whole secrets context',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '          persist-credentials: false\n',
        '          persist-credentials: false\n          token: ${{ secrets }}\n',
      ),
    ],
    [
      'secrets-scope',
      'SECRETS.OTHER in upper case in the build job',
      DEPLOY_WORKFLOW,
      seed(
        build,
        PUBLISH_STEP,
        `${PUBLISH_STEP}        env:\n          T: \${{ SECRETS.OTHER }}\n`,
      ),
    ],
    // The token only as env on the single deploy step (review finding 3a).
    [
      'token-form',
      'the token as job-level env in deploy-staging',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '    timeout-minutes: 15\n',
        `    timeout-minutes: 15\n    env:\n      VERCEL_TOKEN: ${TOKEN_ENV}\n`,
      ),
    ],
    [
      'token-scope',
      'the token as workflow-level env',
      DEPLOY_WORKFLOW,
      seed(
        build,
        "env:\n  NEXT_TELEMETRY_DISABLED: '1'\n",
        `env:\n  NEXT_TELEMETRY_DISABLED: '1'\n  VERCEL_TOKEN: ${TOKEN_ENV}\n`,
      ),
    ],
    [
      'token-form',
      'the token env value changed to an expression with extra logic',
      DEPLOY_WORKFLOW,
      seed(build, TOKEN_ENV, "${{ secrets.VERCEL_TOKEN_STAGING || 'x' }}"),
    ],
    // The deploy condition and the re-check, exactly (review finding 3b).
    ...(
      [
        ['|| always()', `${NEW_IF} || always()`],
        ['|| workflow_dispatch', `${NEW_IF} || github.event_name == 'workflow_dispatch'`],
        ['|| true', `${NEW_IF} || true`],
        [
          'a wrapping that ors the push alone',
          "github.event_name == 'push' || github.ref == 'refs/heads/develop'",
        ],
        ['a negated ref', "github.event_name == 'push' && github.ref != 'refs/heads/develop'"],
        ['a different branch', "github.event_name == 'push' && github.ref == 'refs/heads/main'"],
        ['an extra clause', `${NEW_IF} && always()`],
        // D-154: both Vercel variables must be checked, and only with `&&`.
        ['the project variable check dropped', `${OLD_IF} && vars.VERCEL_ORG_ID != ''`],
        ['the organisation variable check dropped', `${OLD_IF} && vars.VERCEL_PROJECT_ID != ''`],
        [
          'the variable checks joined with || to the develop push',
          `${OLD_IF} || vars.VERCEL_ORG_ID != '' && vars.VERCEL_PROJECT_ID != ''`,
        ],
        [
          'the variable checks ored with each other and with the push',
          `github.event_name == 'push' && (github.ref == 'refs/heads/develop' || vars.VERCEL_ORG_ID != '') && vars.VERCEL_PROJECT_ID != ''`,
        ],
        [
          'the variable checks in front of the push check',
          `vars.VERCEL_ORG_ID != '' && vars.VERCEL_PROJECT_ID != '' && ${OLD_IF}`,
        ],
        [
          'the variable checks ored together',
          `${OLD_IF} && (vars.VERCEL_ORG_ID != '' || vars.VERCEL_PROJECT_ID != '')`,
        ],
        [
          'a variable compared with the wrong value',
          `${OLD_IF} && vars.VERCEL_ORG_ID == '' && vars.VERCEL_PROJECT_ID != ''`,
        ],
      ] as const
    ).map(([label, condition]): [string, string, string, string] => [
      'deploy-shape',
      `deploy-staging if with ${label}`,
      DEPLOY_WORKFLOW,
      seed(build, NEW_IF, condition),
    ]),
    [
      'deploy-shape',
      'the re-check step that exits 0',
      DEPLOY_WORKFLOW,
      seed(build, '            exit 1\n', '            exit 0\n'),
    ],
    [
      'deploy-shape',
      'the re-check step with || true',
      DEPLOY_WORKFLOW,
      seed(build, '            exit 1\n', '            exit 1 || true\n'),
    ],
    [
      'deploy-shape',
      'the re-check step that no longer tests the ref',
      DEPLOY_WORKFLOW,
      seed(build, ' || [ "$GITHUB_REF" != "refs/heads/develop" ]', ''),
    ],
    [
      'deploy-shape',
      'the re-check step with a condition of its own',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '      - name: Confirm this is a push to develop\n',
        '      - name: Confirm this is a push to develop\n        if: always()\n',
      ),
    ],
    [
      'deploy-shape',
      'the re-check step with continue-on-error',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '      - name: Confirm this is a push to develop\n',
        '      - name: Confirm this is a push to develop\n        continue-on-error: true\n',
      ),
    ],
    // Least privilege (review finding 7).
    [
      'deploy-shape',
      'deploy-staging without permissions: {}',
      DEPLOY_WORKFLOW,
      seed(build, '    permissions: {}\n', ''),
    ],
    [
      'deploy-shape',
      'deploy-staging with contents: read instead of {}',
      DEPLOY_WORKFLOW,
      seed(build, '    permissions: {}\n', '    permissions:\n      contents: read\n'),
    ],
    // Script injection: only known-safe expressions inside run: (T8).
    ...(
      [
        ['github.head_ref', '${{ github.head_ref }}'],
        ['github.ref_name', '${{ github.ref_name }}'],
        ['a pull request title', '${{ github.event.pull_request.title }}'],
        ['a commit message', '${{ github.event.head_commit.message }}'],
        ['an issue body', '${{ github.event.issue.body }}'],
        ['a label name', '${{ github.event.label.name }}'],
        ['an author email', '${{ github.event.pusher.email }}'],
        ['github.event.inputs', '${{ github.event.inputs.name }}'],
        ['inputs', '${{ inputs.name }}'],
        ['a step output', '${{ steps.prebuilt.outputs.built }}'],
        ['a needs output', '${{ needs.build.outputs.value }}'],
        ['env', '${{ env.NAME }}'],
        ['vars', '${{ vars.NAME }}'],
        ['the whole github context', '${{ toJSON(github) }}'],
        ['bracket access', "${{ github['head_ref'] }}"],
        ['mixed case', '${{ GitHub.Head_Ref }}'],
        ['spaces around the dot', '${{ github . head_ref }}'],
        ['inside format()', "${{ format('x {0}', github.head_ref) }}"],
        [
          'inside a safe-looking condition',
          "${{ github.event_name == 'push' && github.head_ref }}",
        ],
        ['a safe context next to an unsafe one', '${{ github.sha }} ${{ github.head_ref }}'],
        [
          'a changed constant expression',
          "${{ github.ref == 'refs/heads/main' && '--require-out' || '' }}",
        ],
        ['an unclosed expression', '${{ github.sha'],
        ['a }} inside a quoted string', "${{ format('}}', github.head_ref) }}"],
        ['a }} at the start of a quoted string', "${{ format('}}{0}', github.head_ref) }}"],
        ['an unbalanced quote', "${{ format('x, github.head_ref) }}"],
        ['an unbalanced quote after an escaped quote', "${{ format('it''s, github.head_ref) }}"],
      ] as const
    ).flatMap(([label, expression]): Array<[string, string, string, string]> => [
      [
        'run-expression',
        `${label} in a run: of the build job`,
        DEPLOY_WORKFLOW,
        seed(build, '        run: npm ci\n', `        run: echo ${expression}\n`),
      ],
      [
        'run-expression',
        `${label} in a run: of checks.yml`,
        'checks.yml',
        seed(checks, '        run: npm ci\n', `        run: echo ${expression}\n`),
      ],
    ]),
    [
      'run-expression',
      'an unsafe expression in a later line of a multi-line run: in deploy-staging',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '            exit 1\n          fi\n',
        '            exit 1\n          fi\n          echo ${{ github.event.head_commit.message }}\n',
      ),
    ],
    // No GitHub environments on Free (D-150).
    [
      'environment',
      'environment: on deploy-staging',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '    timeout-minutes: 15\n',
        '    timeout-minutes: 15\n    environment: staging\n',
      ),
    ],
    [
      'environment',
      'environment: on the build job',
      DEPLOY_WORKFLOW,
      seed(build, '  build:\n', '  build:\n    environment: production\n'),
    ],
    [
      'environment',
      'an environment mapping on a job in checks.yml',
      'checks.yml',
      seed(
        checks,
        '  checks:\n',
        '  checks:\n    environment:\n      name: x\n      url: https://x.test\n',
      ),
    ],
    // The deploy job's re-check cannot be disturbed through env (T8).
    ...(
      [
        ['GITHUB_REF', 'GITHUB_REF'],
        ['GITHUB_EVENT_NAME', 'GITHUB_EVENT_NAME'],
        ['another GITHUB_ name', 'GITHUB_SHA'],
        ['a RUNNER_ name', 'RUNNER_TEMP'],
        ['lower case', 'github_ref'],
      ] as const
    ).flatMap(([label, name]): Array<[string, string, string, string]> => [
      [
        'recheck-env',
        `${label} in the env of the deploy step`,
        DEPLOY_WORKFLOW,
        seed(
          build,
          '          VERCEL_ORG_ID:',
          `          ${name}: refs/heads/develop\n          VERCEL_ORG_ID:`,
        ),
      ],
      [
        'recheck-env',
        `${label} in the job-level env of deploy-staging`,
        DEPLOY_WORKFLOW,
        seed(
          build,
          '    timeout-minutes: 15\n',
          `    timeout-minutes: 15\n    env:\n      ${name}: refs/heads/develop\n`,
        ),
      ],
      [
        'recheck-env',
        `${label} in the workflow-level env`,
        DEPLOY_WORKFLOW,
        seed(
          build,
          "  NEXT_TELEMETRY_DISABLED: '1'\n",
          `  NEXT_TELEMETRY_DISABLED: '1'\n  ${name}: refs/heads/develop\n`,
        ),
      ],
    ]),
    [
      'recheck-env',
      'GITHUB_REF in the env of the re-check step itself',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '      - name: Confirm this is a push to develop\n',
        '      - name: Confirm this is a push to develop\n        env:\n          GITHUB_REF: refs/heads/develop\n',
      ),
    ],
    [
      'recheck-env',
      'any env (BASH_ENV) on the re-check step',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '      - name: Confirm this is a push to develop\n',
        '      - name: Confirm this is a push to develop\n        env:\n          BASH_ENV: /tmp/x\n',
      ),
    ],
    [
      'recheck-env',
      'a RUNNER_ name in the env of the deploy step (RUNNER_DEBUG)',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '          VERCEL_ORG_ID:',
        '          RUNNER_DEBUG: "1"\n          VERCEL_ORG_ID:',
      ),
    ],
    [
      'deploy-shape',
      'the re-check step moved after another step',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '      - name: Confirm this is a push to develop\n',
        '      - name: Something first\n        run: echo hi\n\n      - name: Confirm this is a push to develop\n',
      ),
    ],
    // The token only as the VERCEL_TOKEN environment variable (T8).
    [
      'token-form',
      'the token as a --token argument',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '--environment=preview --yes',
        '--environment=preview --yes --token "$VERCEL_TOKEN"',
      ),
    ],
    [
      'token-form',
      'the token under another env name',
      DEPLOY_WORKFLOW,
      seed(build, '          VERCEL_TOKEN: ${{', '          MY_TOKEN: ${{'),
    ],
    // recheck-env: defaults and the names that change how the re-check's shell starts (T8 review).
    [
      'recheck-env',
      'defaults: with a shell at workflow level of content-build.yml',
      DEPLOY_WORKFLOW,
      seed(
        build,
        "  NEXT_TELEMETRY_DISABLED: '1'\n",
        "  NEXT_TELEMETRY_DISABLED: '1'\ndefaults:\n  run:\n    shell: python {0}\n",
      ),
    ],
    [
      'recheck-env',
      'defaults: with a working-directory at workflow level of content-build.yml',
      DEPLOY_WORKFLOW,
      seed(
        build,
        "  NEXT_TELEMETRY_DISABLED: '1'\n",
        "  NEXT_TELEMETRY_DISABLED: '1'\ndefaults:\n  run:\n    working-directory: /tmp\n",
      ),
    ],
    [
      'recheck-env',
      'defaults: with a shell on deploy-staging',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '    timeout-minutes: 15\n',
        '    timeout-minutes: 15\n    defaults:\n      run:\n        shell: python {0}\n',
      ),
    ],
    [
      'recheck-env',
      'defaults: with a working-directory on deploy-staging',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '    timeout-minutes: 15\n',
        '    timeout-minutes: 15\n    defaults:\n      run:\n        working-directory: /tmp\n',
      ),
    ],
    ...(
      [
        'BASH_ENV',
        'ENV',
        'PATH',
        'NODE_OPTIONS',
        'SHELLOPTS',
        'BASHOPTS',
        'PS4',
        'LD_PRELOAD',
        'LD_LIBRARY_PATH',
        'DYLD_INSERT_LIBRARIES',
        'bash_env',
        'Path',
        'ld_preload',
      ] as const
    ).flatMap((name): Array<[string, string, string, string]> => [
      [
        'recheck-env',
        `${name} in the env of the deploy step`,
        DEPLOY_WORKFLOW,
        seed(
          build,
          '          VERCEL_ORG_ID:',
          `          ${name}: /tmp/x\n          VERCEL_ORG_ID:`,
        ),
      ],
      [
        'recheck-env',
        `${name} in the job-level env of deploy-staging`,
        DEPLOY_WORKFLOW,
        seed(
          build,
          '    timeout-minutes: 15\n',
          `    timeout-minutes: 15\n    env:\n      ${name}: /tmp/x\n`,
        ),
      ],
      [
        'recheck-env',
        `${name} in the workflow-level env of content-build.yml`,
        DEPLOY_WORKFLOW,
        seed(
          build,
          "  NEXT_TELEMETRY_DISABLED: '1'\n",
          `  NEXT_TELEMETRY_DISABLED: '1'\n  ${name}: /tmp/x\n`,
        ),
      ],
    ]),
    [
      'recheck-env',
      'PATH in the env of the install step of deploy-staging',
      DEPLOY_WORKFLOW,
      seed(
        build,
        '      - name: Install the Vercel CLI\n',
        '      - name: Install the Vercel CLI\n        env:\n          PATH: /tmp/x\n',
      ),
    ],
    // token-form: the short flag too.
    [
      'token-form',
      'the token as a -t argument',
      DEPLOY_WORKFLOW,
      seed(build, '--environment=preview --yes', '--environment=preview --yes -t "$VERCEL_TOKEN"'),
    ],
    [
      'token-form',
      'a -t=x argument on the deploy command',
      DEPLOY_WORKFLOW,
      seed(build, '--environment=preview --yes', '--environment=preview --yes -t=x'),
    ],
    [
      'token-form',
      'a -t argument in another deploy-staging step',
      DEPLOY_WORKFLOW,
      seed(build, ' --no-fund vercel@', ' --no-fund -t vercel@'),
    ],
    ['parse', 'YAML that does not parse', 'checks.yml', 'jobs: [unclosed'],
    ['parse', 'a file with no jobs', 'checks.yml', 'name: nothing\n'],
  ];

  it.each(cases)('[%s] %s', (rule, _name, file, text) => {
    const violations = checkWorkflow(file, text);
    expect(violations.length, `no violation for: ${_name}`).toBeGreaterThan(0);
    expect(violations.join('\n')).toContain(`[${rule}]`);
  });

  it.each([
    ['an unbalanced quote', "${{ format('x, github.sha) }}", 'unbalanced quote'],
    ['a missing }}', '${{ github.sha', 'no closing'],
    ['a }} only inside a string', "${{ format('}}', github.sha)", 'no closing'],
  ])('refuses %s even when every context is safe', (_label, expression, message) => {
    const violations = checkWorkflow(
      DEPLOY_WORKFLOW,
      seed(build, '        run: npm ci\n', `        run: echo ${expression}\n`),
    );
    expect(violations.join('\n')).toContain('[run-expression]');
    expect(violations.join('\n')).toContain(message);
  });

  it('fails when deploy-staging is declared in another workflow file', () => {
    const synthetic = [
      'name: other',
      'on: push',
      'permissions:',
      '  contents: read',
      'jobs:',
      '  deploy-staging:',
      '    runs-on: ubuntu-24.04',
      '    steps:',
      '      - run: echo "$T"',
      '        env:',
      `          T: ${TOKEN_ENV}`,
      '',
    ].join('\n');
    expect(checkWorkflow('other.yml', synthetic).join('\n')).toContain('[token-scope]');
  });
});

describe('the guard on a folder', () => {
  async function folderWith(files: Record<string, string>) {
    const dir = await mkdtemp(path.join(tmpdir(), 'guard-'));
    for (const [name, content] of Object.entries(files)) {
      await mkdir(path.dirname(path.join(dir, name)), { recursive: true });
      await writeFile(path.join(dir, name), content);
    }
    return dir;
  }

  it('fails when there are no workflow files', async () => {
    const dir = await folderWith({ 'README.txt': 'nothing' });
    try {
      expect((await checkDirectory(dir)).join('\n')).toContain('no workflow files');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('fails when a local action outside workflows mentions the token', async () => {
    const dir = await folderWith({
      'workflows/checks.yml': checks,
      'actions/leak/action.yml':
        'name: leak\nruns:\n  using: composite\n  steps: []\n# VERCEL_TOKEN_STAGING\n',
    });
    try {
      expect((await checkDirectory(dir)).join('\n')).toContain('[token-scope]');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('exits 1 from the command line when a rule is broken', async () => {
    const dir = await folderWith({
      'workflows/checks.yml': seed(checks, CHECKOUT, 'actions/checkout@v7'),
    });
    try {
      const result = spawnSync(process.execPath, [guardPath, dir], { encoding: 'utf8' });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('[pinned]');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
