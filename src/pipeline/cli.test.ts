import { spawnSync } from 'node:child_process';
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

/** The real CLI, run by Node directly. Only `check` and no-op runs, so nothing is built. */
function cli(args: string[], env: Record<string, string> = {}) {
  return spawnSync(process.execPath, ['src/pipeline/cli.ts', ...args], {
    cwd: REPO_ROOT,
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

  it('main in pre-content exits 0 and builds nothing', () => {
    const result = cli(['publish'], {
      GITHUB_ACTIONS: 'true',
      GITHUB_EVENT_NAME: 'push',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_WORKFLOW_REF: 'o/r/.github/workflows/content-build.yml@refs/heads/main',
      GITHUB_JOB: 'build',
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('nothing to do');
  });
});
