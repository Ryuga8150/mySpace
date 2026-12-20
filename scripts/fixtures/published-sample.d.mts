// Types for published-sample.mjs, so TypeScript tests can import it (tsconfig has allowJs off).

export const SAMPLE_PATH: string;

export const SAMPLE_OPTIONS: {
  mode: 'public';
  origin: string;
  sampleData: boolean;
  phase: 'pre-content';
};

export type GeneratedSample = { ok: true; text: string } | { ok: false; lines: string[] };

/** Reads, checks and resolves the fixtures under `root`; returns the snapshot's text or the errors. */
export function generatePublishedSample(root: string): Promise<GeneratedSample>;

/** Rewrites the snapshot under `root`. Resolves to the exit code: 0 written, 1 errors (nothing written). */
export function main(
  root: string,
  log?: (line: string) => void,
  logError?: (line: string) => void,
): Promise<number>;
