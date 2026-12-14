import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseArgs } from './cli.ts';
import { REPO_ROOT } from './test-support.ts';

describe('parseArgs', () => {
  it('reads a command and the local flags', () => {
    expect(parseArgs(['publish', '--preview', '--content'])).toEqual({
      command: 'publish',
      flags: { content: true, preview: true, checkLinks: false },
    });
    expect(parseArgs(['--check-links', 'check']).flags.checkLinks).toBe(true);
  });

  it('rejects an unknown command or option, and a missing or doubled command', () => {
    expect(parseArgs(['build']).problem).toMatch(/Unknown command/);
    expect(parseArgs(['check', '--fixtures']).problem).toMatch(/Unknown option/);
    expect(parseArgs([]).problem).toMatch(/Give a command/);
    expect(parseArgs(['check', 'publish']).problem).toMatch(/one command/);
  });
});

/**
 * A throwaway copy of the pipeline (source, config, package.json, a link to node_modules), so a CLI run that
 * clears output folders never touches the real repository's out/.
 */
function copyOfRepo(): string {
  const root = mkdtempSync(join(tmpdir(), 'myspace-cli-'));
  for (const folder of ['src/pipeline', 'src/contract', 'config']) {
    mkdirSync(join(root, folder), { recursive: true });
    cpSync(join(REPO_ROOT, folder), join(root, folder), { recursive: true });
  }
  cpSync(join(REPO_ROOT, 'package.json'), join(root, 'package.json'));
  symlinkSync(join(REPO_ROOT, 'node_modules'), join(root, 'node_modules'));
  return root;
}

/** The real CLI, run by Node directly. Only `check` and no-op runs, so nothing is built. */
function cli(args: string[], env: Record<string, string> = {}, cwd: string = REPO_ROOT) {
  return spawnSync(process.execPath, ['src/pipeline/cli.ts', ...args], {
    cwd,
    encoding: 'utf8',
    env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', NODE_ENV: 'test', ...env },
  });
}

describe('node src/pipeline/cli.ts (no runner package)', () => {
  it('check passes on the fixtures', () => {
    const result = cli(['check']);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('check: passed');
  });

  it('exits 2 with usage for a bad command', () => {
    const result = cli(['nonsense']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('Usage:');
  });

  it('in CI, refuses a source flag and a pre-set MYSPACE_DATA_FILE with exit 2', () => {
    const base = {
      GITHUB_ACTIONS: 'true',
      GITHUB_EVENT_NAME: 'push',
      GITHUB_REF: 'refs/heads/develop',
      GITHUB_WORKFLOW_REF: 'o/r/.github/workflows/content-build.yml@refs/heads/develop',
      GITHUB_JOB: 'build',
    };
    expect(cli(['publish', '--content'], base).status).toBe(2);
    const withData = cli(['publish'], { ...base, MYSPACE_DATA_FILE: '/tmp/x.json' });
    expect(withData.status).toBe(2);
    expect(withData.stdout).toContain('MYSPACE_DATA_FILE');
  });

  it('main in pre-content exits 0, builds nothing and removes a stale out/', () => {
    const root = copyOfRepo();
    mkdirSync(join(root, 'out'));
    writeFileSync(join(root, 'out/index.html'), 'stale');
    const result = cli(
      ['publish'],
      {
        GITHUB_ACTIONS: 'true',
        GITHUB_EVENT_NAME: 'push',
        GITHUB_REF: 'refs/heads/main',
        GITHUB_WORKFLOW_REF: 'o/r/.github/workflows/content-build.yml@refs/heads/main',
        GITHUB_JOB: 'build',
      },
      root,
    );
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('nothing to do');
    expect(existsSync(join(root, 'out'))).toBe(false);
  });

  it('an odd GITHUB_ACTIONS value is still CI (fails closed)', () => {
    const result = cli(['check'], { GITHUB_ACTIONS: 'false' });
    expect(result.status).toBe(2);
    expect(result.stdout).toContain('CI run');
  });

  it('a bad option with a number in it is not echoed back', () => {
    const result = cli(['check', '--call-9876543210']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('Unknown option');
    expect(result.stderr).not.toContain('9876543210');
  });
});
