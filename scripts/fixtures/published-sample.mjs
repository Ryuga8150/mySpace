// The generated published sample (D-160, workflow.md section 13.2).
//
// `fixtures/published/sample-site.json` is a reviewed snapshot of what the pipeline makes of
// `fixtures/content/valid/`. It is never edited or merged by hand: this script rewrites it, and a test
// (src/pipeline/resolve.test.ts) keeps it equal to the resolver's output.
//
//   npm run fixtures:published
//
// Run by Node directly (type stripping), with no runner package, like src/pipeline/cli.ts. It uses the
// pipeline's own functions: read the fixture files, check them, resolve them. If the fixtures have check
// or resolve errors it prints them and writes nothing (exit code 1).

import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { checkFiles } from '../../src/pipeline/check.ts';
import { FIXTURES_DIR, readContentFiles } from '../../src/pipeline/load.ts';
import { formatFinding, sortFindings } from '../../src/pipeline/report.ts';
import { resolveContent } from '../../src/pipeline/resolve.ts';

/** Where the snapshot lives, relative to the repository root. */
export const SAMPLE_PATH = 'fixtures/published/sample-site.json';

/**
 * The options the sample is made with: a public build of sample data, before real content, at the example
 * origin (the same options the resolver test uses).
 */
export const SAMPLE_OPTIONS = {
  mode: 'public',
  origin: 'https://example.com',
  sampleData: true,
  phase: 'pre-content',
};

/**
 * The snapshot's reading order: `schemaVersion` first in the document, and `anchor` just before `href` in an
 * entry. (The resolver builds its objects in another order, which the contract doesn't care about, so this
 * only keeps the snapshot as it has always been laid out.) Every other key keeps the resolver's order.
 */
function inReadingOrder(value, isRoot = false) {
  if (Array.isArray(value)) return value.map((item) => inReadingOrder(item));
  if (value === null || typeof value !== 'object') return value;
  const keys = Object.keys(value);
  if (isRoot && keys.includes('schemaVersion')) {
    keys.splice(keys.indexOf('schemaVersion'), 1);
    keys.unshift('schemaVersion');
  }
  if (keys.includes('anchor') && keys.includes('href')) {
    keys.splice(keys.indexOf('anchor'), 1);
    keys.splice(keys.indexOf('href'), 0, 'anchor');
  }
  return Object.fromEntries(keys.map((key) => [key, inReadingOrder(value[key])]));
}

/**
 * Reads, checks and resolves the fixtures under `root`. Returns `{ ok: true, text }` with the exact text of
 * the snapshot, or `{ ok: false, lines }` with the findings that stop it. The text is laid out by Prettier
 * with the repository's own settings, so it also passes `npm run format:check`. (Prettier keeps an object open
 * when it was open in the text it is given, hence the indented JSON going in.)
 */
export async function generatePublishedSample(root) {
  const files = readContentFiles(root, FIXTURES_DIR);
  const checked = checkFiles(files);
  if (!checked.ok) {
    return { ok: false, lines: sortFindings(checked.errors).map(formatFinding) };
  }
  const resolved = resolveContent(checked.set, SAMPLE_OPTIONS);
  const errors = resolved.findings.filter((finding) => finding.severity === 'error');
  if (errors.length > 0 || resolved.document === undefined) {
    return { ok: false, lines: sortFindings(errors).map(formatFinding) };
  }
  const path = join(root, SAMPLE_PATH);
  const config = (await resolveConfig(path)) ?? {};
  const text = await format(JSON.stringify(inReadingOrder(resolved.document, true), null, 2), {
    ...config,
    filepath: path,
  });
  return { ok: true, text };
}

/** Rewrites the snapshot. Returns the exit code: 0 written, 1 the fixtures have errors (nothing written). */
export async function main(root, log = console.log, logError = console.error) {
  const result = await generatePublishedSample(root);
  if (!result.ok) {
    logError(`The fixtures have errors, so ${SAMPLE_PATH} was not written:`);
    for (const line of result.lines) logError(line);
    logError(
      'Fix the fixtures in fixtures/content/valid/ and run `npm run fixtures:published` again.',
    );
    return 1;
  }
  writeFileSync(join(root, SAMPLE_PATH), result.text);
  log(`Wrote ${SAMPLE_PATH} from ${FIXTURES_DIR}/.`);
  return 0;
}

// Run only when started as a script, never when imported by a test.
if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(resolve(fileURLToPath(new URL('../..', import.meta.url))));
}
