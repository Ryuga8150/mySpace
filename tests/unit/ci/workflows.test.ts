import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

// Pins the shape of the real workflows and vercel.json against the T4 acceptance list.

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const text = (file: string) => readFileSync(path.join(repoRoot, file), 'utf8');

type Step = {
  name?: string;
  id?: string;
  if?: string;
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  env?: Record<string, string>;
  'working-directory'?: string;
};
type Job = {
  needs?: string;
  if?: string;
  permissions?: unknown;
  steps: Step[];
  concurrency?: { group: string; 'cancel-in-progress': boolean };
};
type Workflow = {
  name: string;
  on: Record<string, unknown>;
  permissions: Record<string, string>;
  env?: Record<string, string>;
  jobs: Record<string, Job>;
};

const checksText = text('.github/workflows/checks.yml');
const buildText = text('.github/workflows/content-build.yml');
const checks = parse(checksText) as Workflow;
const content = parse(buildText) as Workflow;
const build = content.jobs.build as Job;
const deploy = content.jobs['deploy-staging'] as Job;
const vercelJson = JSON.parse(text('vercel.json')) as Record<string, unknown>;

const runs = (job: Job) => job.steps.map((step) => step.run ?? '');

describe('every workflow: telemetry', () => {
  it('switches Next.js telemetry off at workflow level', () => {
    expect(checks.env).toEqual({ NEXT_TELEMETRY_DISABLED: '1' });
    expect(content.env).toEqual({ NEXT_TELEMETRY_DISABLED: '1' });
  });
});

describe('checks.yml', () => {
  it('runs on every branch push and on pull requests', () => {
    expect(Object.keys(checks.on).sort()).toEqual(['pull_request', 'push']);
    expect(checks.on.push).toEqual({ branches: ['**'] });
  });

  it('has read-only contents permission, no secrets and no id-token', () => {
    expect(checks.permissions).toEqual({ contents: 'read' });
    expect(Object.keys(checks.jobs)).toEqual(['checks']);
    expect(checks.jobs.checks?.permissions).toBeUndefined();
    expect(JSON.stringify(checks)).not.toMatch(/secrets|id-token|vars\./);
  });

  it("uses Node from .nvmrc, then npm ci, then installs Playwright's Chromium, then npm run suite", () => {
    const steps = (checks.jobs.checks as Job).steps;
    expect(steps.find((step) => step.uses?.startsWith('actions/setup-node'))?.with).toEqual({
      'node-version-file': '.nvmrc',
    });
    // `npx` runs the Playwright that `npm ci` installed, so the browser matches the lockfile (T7).
    expect(steps.map((step) => step.run).filter(Boolean)).toEqual([
      'npm ci',
      'npx playwright install --with-deps chromium',
      'npm run suite',
    ]);
  });
});

describe('content-build.yml', () => {
  it('runs on pushes to develop and main, and manually; nothing else', () => {
    expect(Object.keys(content.on).sort()).toEqual(['push', 'workflow_dispatch']);
    expect(content.on.push).toEqual({ branches: ['develop', 'main'] });
  });

  it('has read-only contents permission and no id-token', () => {
    expect(content.permissions).toEqual({ contents: 'read' });
    expect(build.permissions).toBeUndefined();
    // deploy-staging asks for no GITHUB_TOKEN scopes at all.
    expect(deploy.permissions).toEqual({});
    expect(JSON.stringify(content)).not.toContain('id-token');
  });

  it('has exactly the build and deploy-staging jobs', () => {
    expect(Object.keys(content.jobs)).toEqual(['build', 'deploy-staging']);
  });

  describe('build', () => {
    it('references no secret and no variable', () => {
      const asJson = JSON.stringify(build);
      expect(asJson).not.toMatch(/secrets|vars\.|VERCEL/);
    });

    it('installs, publishes with no flags, wraps the output without the CLI, then uploads "site"', () => {
      expect(runs(build).filter(Boolean)).toEqual([
        'npm ci',
        'npm run publish',
        "node scripts/ci/build-output.mjs ${{ github.ref == 'refs/heads/develop' && '--require-out' || '' }}",
      ]);
      expect(runs(build).join('\n')).not.toMatch(/vercel/i);
      const upload = build.steps.find((step) => step.uses?.startsWith('actions/upload-artifact'));
      expect(upload?.with).toMatchObject({
        name: 'site',
        path: '.vercel/output',
        'if-no-files-found': 'error',
      });
      expect(upload?.if).toBe("steps.prebuilt.outputs.built == 'true'");
      expect(build.steps.find((step) => step.id === 'prebuilt')).toBeDefined();
    });

    it('takes Node from .nvmrc', () => {
      const setup = build.steps.find((step) => step.uses?.startsWith('actions/setup-node'));
      expect(setup?.with).toEqual({ 'node-version-file': '.nvmrc' });
    });
  });

  describe('deploy-staging', () => {
    it('needs build and runs only for a push to develop', () => {
      expect(deploy.needs).toBe('build');
      expect(deploy.if).toBe("github.event_name == 'push' && github.ref == 'refs/heads/develop'");
    });

    it('serialises deploys without cancelling a running one', () => {
      expect(deploy.concurrency).toEqual({ group: 'deploy-staging', 'cancel-in-progress': false });
    });

    it('re-checks the event and ref in its first step', () => {
      expect(deploy.steps[0]?.run).toContain('GITHUB_EVENT_NAME');
      expect(deploy.steps[0]?.run).toContain('GITHUB_REF');
    });

    it('has no checkout and downloads the run\'s "site" artifact', () => {
      expect(deploy.steps.some((step) => step.uses?.startsWith('actions/checkout'))).toBe(false);
      const download = deploy.steps.find((step) =>
        step.uses?.startsWith('actions/download-artifact'),
      );
      expect(download?.with).toMatchObject({ name: 'site' });
      expect(download?.with).not.toHaveProperty('run-id');
      expect(download?.with).not.toHaveProperty('github-token');
    });

    it('installs only the Vercel CLI, at an exact version, without lifecycle scripts', () => {
      const install = deploy.steps.find((step) => step.name === 'Install the Vercel CLI');
      expect(install?.run).toMatch(/^npm install --prefix "\$RUNNER_TEMP\/vercel-cli" /);
      expect(install?.run).toContain('--ignore-scripts');
      expect(install?.run).toMatch(/ vercel@\d+\.\d+\.\d+$/);
    });

    it('deploys a preview from prebuilt output, with the token as an env var on one step', () => {
      const deployStep = deploy.steps.find((step) => step.name === 'Deploy the preview');
      expect(deployStep?.env).toEqual({
        VERCEL_TOKEN: '${{ secrets.VERCEL_TOKEN_STAGING }}',
        VERCEL_ORG_ID: '${{ vars.VERCEL_ORG_ID }}',
        VERCEL_PROJECT_ID: '${{ vars.VERCEL_PROJECT_ID }}',
      });
      const command = deployStep?.run ?? '';
      expect(command).toContain('deploy');
      expect(command).toContain('--prebuilt');
      expect(command).toContain('--environment=preview');
      // The token reaches the CLI only through the VERCEL_TOKEN environment variable, which the
      // CLI reads itself; never as an argument (T8). Phase D confirms the CLI picks it up.
      expect(command).not.toMatch(/--token|\$VERCEL_TOKEN|VERCEL_TOKEN_STAGING/);
      expect(command).not.toMatch(/--prod|production/);
      expect(command).not.toMatch(/echo|secrets\./);
      const withToken = deploy.steps.filter((step) =>
        JSON.stringify(step).includes('VERCEL_TOKEN_STAGING'),
      );
      expect(withToken).toEqual([deployStep]);
    });

    it('uses the same Node major as .nvmrc', () => {
      const setup = deploy.steps.find((step) => step.uses?.startsWith('actions/setup-node'));
      expect(String(setup?.with?.['node-version'])).toBe(text('.nvmrc').trim());
    });
  });
});

describe('every workflow', () => {
  it('pins each action to a full commit SHA with a version comment', () => {
    for (const source of [checksText, buildText]) {
      const lines = source.split('\n').filter((line) => /\buses:/.test(line));
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) {
        expect(line).toMatch(/uses: [\w.-]+\/[\w.-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/);
      }
    }
  });

  it('has no environment: on any job (D-150)', () => {
    for (const workflow of [checks, content]) {
      for (const job of Object.values(workflow.jobs)) {
        expect(job).not.toHaveProperty('environment');
      }
    }
  });

  it('has nothing for production or Google', () => {
    for (const source of [JSON.stringify(checks), JSON.stringify(content)]) {
      expect(source).not.toMatch(/--prod\b|id-token|google|gcloud|workload/i);
    }
  });
});

describe('vercel.json', () => {
  it('turns Git deployments off and sets clean addresses, with no trailing slash', () => {
    expect(vercelJson.git).toEqual({ deploymentEnabled: false });
    expect(vercelJson.cleanUrls).toBe(true);
    expect(vercelJson.trailingSlash).toBe(false);
  });

  it('has no rewrites, redirects or routes', () => {
    for (const key of ['rewrites', 'redirects', 'routes']) {
      expect(vercelJson).not.toHaveProperty(key);
    }
  });

  it('sets the documented default header set and nothing that blocks staging privacy', () => {
    const headers = vercelJson.headers as Array<{
      source: string;
      headers: Array<{ key: string; value: string }>;
    }>;
    const keys = headers.flatMap((entry) => entry.headers.map((header) => header.key));
    expect(keys.sort()).toEqual([
      'Cache-Control',
      'Referrer-Policy',
      'X-Content-Type-Options',
      'X-Frame-Options',
    ]);
    // Vercel adds noindex to non-production deployments itself; a fixed X-Robots-Tag here
    // would also apply to production later.
    expect(keys.map((key) => key.toLowerCase())).not.toContain('x-robots-tag');
  });
});
