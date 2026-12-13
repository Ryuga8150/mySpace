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
        'permissions:\n  contents: read\n',
        `permissions:\n  contents: read\nenv:\n  LEAK: ${TOKEN_ENV}\n`,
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
      seed(
        build,
        "github.event_name == 'push' && github.ref == 'refs/heads/develop'",
        "github.event_name == 'push'",
      ),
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
    ['parse', 'YAML that does not parse', 'checks.yml', 'jobs: [unclosed'],
    ['parse', 'a file with no jobs', 'checks.yml', 'name: nothing\n'],
  ];

  it.each(cases)('[%s] %s', (rule, _name, file, text) => {
    const violations = checkWorkflow(file, text);
    expect(violations.length, `no violation for: ${_name}`).toBeGreaterThan(0);
    expect(violations.join('\n')).toContain(`[${rule}]`);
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
