import { describe, expect, it } from 'vitest';
import { NO_FLAGS, resolveSource, SourceError, type SourceFlags } from './source.ts';
import { isPlaceholderOrigin } from './config.ts';

/** A fake GitHub environment. Tests never touch process.env. */
function ci(
  workflow: 'checks.yml' | 'content-build.yml' | 'release.yml',
  options: { event?: string; ref?: string; job?: string; extra?: Record<string, string> } = {},
) {
  const defaultJob = {
    'checks.yml': 'checks',
    'content-build.yml': 'build',
    'release.yml': 'release',
  }[workflow];
  const ref = options.ref ?? 'refs/heads/develop';
  return {
    GITHUB_ACTIONS: 'true',
    GITHUB_EVENT_NAME: options.event ?? 'push',
    GITHUB_REF: ref,
    GITHUB_WORKFLOW_REF: `owner/repo/.github/workflows/${workflow}@${ref}`,
    GITHUB_JOB: options.job ?? defaultJob,
    ...options.extra,
  };
}

const run = (
  env: Record<string, string | undefined>,
  phase: 'pre-content' | 'content',
  flags: SourceFlags = NO_FLAGS,
) => resolveSource({ env, phase, flags });

describe('resolveSource: local runs', () => {
  it('uses fixtures by default, in either phase', () => {
    for (const phase of ['pre-content', 'content'] as const) {
      const decision = run({}, phase);
      expect(decision).toMatchObject({
        context: 'local',
        source: 'fixtures',
        sampleData: true,
        releaseMode: false,
        preview: false,
        realCheck: 'none',
      });
    }
  });

  it('uses the owner content with --content, never in release mode', () => {
    const decision = run({}, 'pre-content', { ...NO_FLAGS, content: true });
    expect(decision).toMatchObject({ source: 'content', sampleData: false, releaseMode: false });
  });

  it('allows --preview and --check-links locally', () => {
    const decision = run({}, 'pre-content', { ...NO_FLAGS, preview: true, checkLinks: true });
    expect(decision).toMatchObject({ preview: true, checkLinks: true, releaseMode: false });
  });

  it('treats a missing or empty GITHUB_ACTIONS as a local run', () => {
    expect(run({}, 'pre-content').context).toBe('local');
    expect(run({ GITHUB_ACTIONS: '' }, 'pre-content').context).toBe('local');
  });
});

describe('resolveSource: CI detection fails closed', () => {
  const flags = { ...NO_FLAGS, content: true };
  it('any non-empty GITHUB_ACTIONS value is CI, so the CI rules apply', () => {
    for (const value of ['true', 'false', '1', 'TRUE', 'yes']) {
      expect(() => run({ GITHUB_ACTIONS: value }, 'pre-content', flags), value).toThrow(
        SourceError,
      );
    }
  });

  it('GITHUB_WORKFLOW_REF or GITHUB_EVENT_NAME alone also means CI', () => {
    expect(() => run({ GITHUB_WORKFLOW_REF: 'x' }, 'pre-content', flags)).toThrow(SourceError);
    expect(() => run({ GITHUB_EVENT_NAME: 'push' }, 'pre-content', flags)).toThrow(SourceError);
    expect(() => run({ GITHUB_EVENT_NAME: '' }, 'pre-content')).toThrow(SourceError);
    expect(() => run({ GITHUB_ACTIONS: 'false' }, 'pre-content')).toThrow(
      /does not name a workflow/,
    );
  });

  it('refuses a source flag and override variables when only GITHUB_EVENT_NAME is set', () => {
    expect(() => run({ GITHUB_EVENT_NAME: 'push' }, 'pre-content', flags)).toThrow(
      /local runs only/,
    );
    expect(() =>
      run({ GITHUB_EVENT_NAME: 'push', MYSPACE_DATA_FILE: '/x' }, 'pre-content'),
    ).toThrow(/override variables/);
  });
});

describe('resolveSource: the CI contexts', () => {
  it('checks, pre-content: fixtures built, real content checked without blocking', () => {
    expect(run(ci('checks.yml', { ref: 'refs/heads/feature/x' }), 'pre-content')).toMatchObject({
      context: 'checks',
      source: 'fixtures',
      realCheck: 'non-blocking',
      sampleData: true,
      releaseMode: false,
    });
  });

  it('checks, content: fixtures built, real content checked in full and blocking', () => {
    expect(run(ci('checks.yml'), 'content')).toMatchObject({
      context: 'checks',
      source: 'fixtures',
      realCheck: 'blocking',
    });
  });

  it('checks also runs for pull requests, whatever the ref', () => {
    const env = ci('checks.yml', { event: 'pull_request', ref: 'refs/pull/4/merge' });
    expect(run(env, 'pre-content').context).toBe('checks');
  });

  it('develop, pre-content: fixtures with the SAMPLE DATA banner', () => {
    expect(run(ci('content-build.yml'), 'pre-content')).toMatchObject({
      context: 'develop',
      source: 'fixtures',
      sampleData: true,
      releaseMode: false,
    });
  });

  it('develop, content: the published real content, no banner', () => {
    expect(run(ci('content-build.yml'), 'content')).toMatchObject({
      context: 'develop',
      source: 'content',
      sampleData: false,
      releaseMode: false,
    });
  });

  it('main, pre-content: builds nothing', () => {
    const env = ci('content-build.yml', { ref: 'refs/heads/main' });
    expect(run(env, 'pre-content')).toMatchObject({ context: 'main', source: 'none' });
  });

  it('main, content: real content in release mode', () => {
    const env = ci('content-build.yml', { ref: 'refs/heads/main' });
    expect(run(env, 'content')).toMatchObject({
      context: 'main',
      source: 'content',
      releaseMode: true,
      sampleData: false,
    });
  });

  it('release, pre-content: not permitted', () => {
    expect(() => run(ci('release.yml', { ref: 'refs/heads/main' }), 'pre-content')).toThrow(
      SourceError,
    );
  });

  it('release, content: real content in release mode', () => {
    expect(run(ci('release.yml', { ref: 'refs/heads/main' }), 'content')).toMatchObject({
      context: 'release',
      source: 'content',
      releaseMode: true,
    });
  });

  it('a manual run on another branch is treated like develop (pre-content: fixtures and the banner)', () => {
    const env = ci('content-build.yml', {
      event: 'workflow_dispatch',
      ref: 'refs/heads/feature/pipeline',
    });
    expect(run(env, 'pre-content')).toMatchObject({
      context: 'develop',
      source: 'fixtures',
      sampleData: true,
      releaseMode: false,
    });
    expect(run(env, 'content')).toMatchObject({ context: 'develop', source: 'content' });
  });

  it('a manual run on main is a main run, and on develop a develop run', () => {
    expect(
      run(
        ci('content-build.yml', { event: 'workflow_dispatch', ref: 'refs/heads/main' }),
        'pre-content',
      ).context,
    ).toBe('main');
    expect(
      run(
        ci('content-build.yml', { event: 'workflow_dispatch', ref: 'refs/heads/develop' }),
        'pre-content',
      ).context,
    ).toBe('develop');
  });

  it('only the content phase decides, never a flag: release mode can only come from the context', () => {
    for (const env of [{} as Record<string, string>, ci('checks.yml'), ci('content-build.yml')]) {
      for (const phase of ['pre-content', 'content'] as const) {
        expect(
          run(env, phase, { ...NO_FLAGS, ...(env.GITHUB_ACTIONS ? {} : { content: true }) })
            .releaseMode,
        ).toBe(false);
      }
    }
  });
});

describe('resolveSource: refusals in CI', () => {
  const envs = {
    checks: ci('checks.yml'),
    develop: ci('content-build.yml'),
    main: ci('content-build.yml', { ref: 'refs/heads/main' }),
    release: ci('release.yml', { ref: 'refs/heads/main' }),
  };

  for (const [name, env] of Object.entries(envs)) {
    for (const flags of [
      { ...NO_FLAGS, content: true },
      { ...NO_FLAGS, preview: true },
      { ...NO_FLAGS, checkLinks: true },
    ]) {
      it(`${name}: refuses ${Object.entries(flags).find(([, v]) => v)?.[0]} flag`, () => {
        expect(() => run(env, 'content', flags)).toThrow(/local runs only/);
      });
    }
    it(`${name}: refuses a pre-set MYSPACE_DATA_FILE`, () => {
      expect(() => run({ ...env, MYSPACE_DATA_FILE: '/tmp/x.json' }, 'content')).toThrow(
        /MYSPACE_DATA_FILE/,
      );
    });
    it(`${name}: refuses any other MYSPACE_ override variable`, () => {
      expect(() => run({ ...env, MYSPACE_SOURCE: 'content' }, 'content')).toThrow(/MYSPACE_SOURCE/);
      expect(() => run({ ...env, myspace_phase: 'content' }, 'content')).toThrow(/myspace_phase/);
    });
  }

  it('refuses a workflow it does not know', () => {
    expect(() =>
      run(
        ci('checks.yml', {
          extra: { GITHUB_WORKFLOW_REF: 'o/r/.github/workflows/evil.yml@refs/heads/x' },
        }),
        'pre-content',
      ),
    ).toThrow(/evil\.yml/);
  });

  it('refuses a CI run with no workflow reference', () => {
    expect(() => run({ GITHUB_ACTIONS: 'true' }, 'pre-content')).toThrow(SourceError);
  });

  it('refuses another job of a known workflow (the deploy job runs no repository code)', () => {
    expect(() => run(ci('content-build.yml', { job: 'deploy-staging' }), 'pre-content')).toThrow(
      /deploy-staging/,
    );
  });

  it('refuses content-build on an event it is not meant for', () => {
    expect(() =>
      run(ci('content-build.yml', { event: 'push', ref: 'refs/heads/feature/x' }), 'pre-content'),
    ).toThrow(SourceError);
    expect(() =>
      run(
        ci('content-build.yml', { event: 'pull_request', ref: 'refs/pull/1/merge' }),
        'pre-content',
      ),
    ).toThrow(SourceError);
  });
});

describe('isPlaceholderOrigin (release mode refuses these)', () => {
  it('flags example domains and reserved test names', () => {
    for (const origin of [
      'https://example.com',
      'https://www.example.org',
      'https://sub.example.net',
      'https://site.test',
      'https://site.example',
      'https://site.invalid',
      'https://app.localhost',
      'https://localhost',
    ]) {
      expect(isPlaceholderOrigin(origin), origin).toBe(true);
    }
  });

  it('accepts a real domain', () => {
    expect(isPlaceholderOrigin('https://sample-owner.internal')).toBe(false);
    expect(isPlaceholderOrigin('https://notexample.com')).toBe(false);
  });
});
