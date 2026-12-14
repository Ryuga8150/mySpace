import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { published } from '../contract/index.ts';

/**
 * Stage 3, Build. Writes the resolved document to its data file and runs `next build` with
 * `MYSPACE_DATA_FILE` pointing at it (the file interface with the app, PCR-m1_foundations "Shared hot spots").
 *
 * - PUBLIC: `.generated/public/site.json`, output in `out/`.
 * - PREVIEW: `.generated/preview/site.json`, output moved into `.generated/preview/out/`. Next always writes
 *   to `out/`, so a public `out/` that exists is set aside while the preview builds and put back afterwards:
 *   public and preview never mix, and a preview never leaves a trace in `out/`.
 */

export const OUT_DIR = 'out';

/**
 * Next.js sends anonymous telemetry from `next build` unless told not to. The pipeline switches it off
 * for every build it runs (local, CI and the e2e temp-copy build), whatever the caller's environment says.
 */
export const NEXT_TELEMETRY_OFF = '1';
export const PREVIEW_OUT_DIR = '.generated/preview/out';
const PREVIEW_STASH = '.generated/preview/.public-out-stash';

/** Runs `next build`. Replaced in tests, so no test builds anything. */
export type NextBuild = (root: string, env: NodeJS.ProcessEnv) => { status: number | null };

export const runNextBuild: NextBuild = (root, env) => {
  const require = createRequire(join(root, 'package.json'));
  const nextBin = require.resolve('next/dist/bin/next');
  return spawnSync(process.execPath, [nextBin, 'build'], { cwd: root, env, stdio: 'inherit' });
};

export function dataFileFor(mode: 'public' | 'preview'): string {
  return mode === 'public' ? published.PUBLIC_DATA_FILE : published.PREVIEW_DATA_FILE;
}

/** Writes the document as JSON (stable key order, as built) and returns the file's path from the root. */
export function writeDataFile(root: string, mode: 'public' | 'preview', document: unknown): string {
  const relativePath = dataFileFor(mode);
  const full = join(root, relativePath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  return relativePath;
}

/** Removes the public outputs of an earlier run, so a failed run leaves nothing stale behind. */
export function cleanPublicOutputs(root: string): void {
  rmSync(join(root, '.generated/public'), { recursive: true, force: true });
  rmSync(join(root, OUT_DIR), { recursive: true, force: true });
}

export interface BuildInput {
  readonly root: string;
  readonly mode: 'public' | 'preview';
  readonly document: unknown;
  readonly env: NodeJS.ProcessEnv;
  readonly next?: NextBuild;
  readonly log?: (line: string) => void;
}

export interface BuildResult {
  readonly ok: boolean;
  readonly dataFile: string;
  /** Where the built site is, from the root. */
  readonly outDir: string;
  readonly message?: string;
}

export function buildSite(input: BuildInput): BuildResult {
  const { root, mode } = input;
  const run = input.next ?? runNextBuild;
  const dataFile = writeDataFile(root, mode, input.document);
  const env = {
    ...input.env,
    MYSPACE_DATA_FILE: join(root, dataFile),
    NEXT_TELEMETRY_DISABLED: NEXT_TELEMETRY_OFF,
  };
  const fail = (message: string, outDir: string): BuildResult => ({
    ok: false,
    dataFile,
    outDir,
    message,
  });

  if (mode === 'public') {
    const result = run(root, env);
    return result.status === 0
      ? { ok: true, dataFile, outDir: OUT_DIR }
      : fail(`next build failed (exit ${result.status ?? 'none'}).`, OUT_DIR);
  }

  // Preview: set a public out/ aside, build, move the result into the preview folder, put the public one back.
  const out = join(root, OUT_DIR);
  const stash = join(root, PREVIEW_STASH);
  const previewOut = join(root, PREVIEW_OUT_DIR);
  rmSync(stash, { recursive: true, force: true });
  rmSync(previewOut, { recursive: true, force: true });
  const hadPublic = existsSync(out);
  if (hadPublic) renameSync(out, stash);
  try {
    const result = run(root, env);
    if (result.status !== 0) {
      return fail(`next build failed (exit ${result.status ?? 'none'}).`, PREVIEW_OUT_DIR);
    }
    if (!existsSync(out)) return fail('next build did not produce out/.', PREVIEW_OUT_DIR);
    renameSync(out, previewOut);
    return { ok: true, dataFile, outDir: PREVIEW_OUT_DIR };
  } finally {
    rmSync(out, { recursive: true, force: true });
    if (hadPublic) renameSync(stash, out);
  }
}
