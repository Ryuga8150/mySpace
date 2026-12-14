import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildSite, NEXT_TELEMETRY_OFF, type NextBuild } from './build.ts';

/** The test environment as a plain record (the real ProcessEnv type insists on NODE_ENV). */
const processEnv = (values: Record<string, string>) => values as NodeJS.ProcessEnv;

const roots: string[] = [];
const tempRoot = () => {
  const root = mkdtempSync(join(tmpdir(), 'myspace-build-'));
  roots.push(root);
  return root;
};
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

/** A fake `next build` that records the environment it was given and writes a minimal out/. */
function recordingNext() {
  const envs: NodeJS.ProcessEnv[] = [];
  const next: NextBuild = (root, env) => {
    envs.push(env);
    mkdirSync(join(root, 'out'), { recursive: true });
    writeFileSync(join(root, 'out/index.html'), '<!doctype html>');
    return { status: 0 };
  };
  return { next, envs };
}

describe('buildSite: the environment given to next build', () => {
  it.each(['public', 'preview'] as const)(
    'switches Next.js telemetry off in %s mode, even when the caller allows it',
    (mode) => {
      const { next, envs } = recordingNext();
      const result = buildSite({
        root: tempRoot(),
        mode,
        document: {},
        env: processEnv({ NEXT_TELEMETRY_DISABLED: '0', PATH: '/bin' }),
        next,
      });
      expect(result.ok).toBe(true);
      expect(NEXT_TELEMETRY_OFF).toBe('1');
      expect(envs).toHaveLength(1);
      expect(envs[0]?.['NEXT_TELEMETRY_DISABLED']).toBe('1');
      // The rest of the caller's environment still reaches the build.
      expect(envs[0]?.['PATH']).toBe('/bin');
    },
  );

  it('switches telemetry off when the caller sets nothing', () => {
    const { next, envs } = recordingNext();
    buildSite({ root: tempRoot(), mode: 'public', document: {}, env: processEnv({}), next });
    expect(envs[0]?.['NEXT_TELEMETRY_DISABLED']).toBe('1');
  });
});
