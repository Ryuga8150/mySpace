import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  SAMPLE_PATH,
  generatePublishedSample,
  main,
} from '../../../scripts/fixtures/published-sample.mjs';

/**
 * `npm run fixtures:published` (D-160): the published sample is generated from the content fixtures and never
 * edited by hand. These tests keep the script honest; src/pipeline/resolve.test.ts keeps the sample equal to
 * the resolver's output.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const temp: string[] = [];

afterEach(() => {
  for (const folder of temp.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/** A throwaway root with the given fixture files and a sentinel in place of the snapshot. */
function rootWith(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(tmpdir(), 'myspace-sample-'));
  temp.push(root);
  mkdirSync(path.join(root, 'fixtures/published'), { recursive: true });
  writeFileSync(path.join(root, SAMPLE_PATH), 'SENTINEL\n');
  for (const [name, text] of Object.entries(files)) {
    const target = path.join(root, 'fixtures/content/valid', name);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
  return root;
}

describe('the published sample generator', () => {
  it('reproduces the committed sample exactly, byte for byte', async () => {
    const result = await generatePublishedSample(repoRoot);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.text).toBe(readFileSync(path.join(repoRoot, SAMPLE_PATH), 'utf8'));
    expect(result.text.endsWith('}\n')).toBe(true);
  }, 30_000);

  it('gives the same text every time', async () => {
    const first = await generatePublishedSample(repoRoot);
    const second = await generatePublishedSample(repoRoot);
    expect(second).toEqual(first);
  }, 30_000);

  it('fails with the findings, and writes nothing, when the fixtures have check errors', async () => {
    const root = rootWith({ 'broken.md': '---\ntype: not-a-real-type\n---\n' });
    const lines: string[] = [];
    const code = await main(
      root,
      () => lines.push('unexpected log'),
      (line) => lines.push(line),
    );
    expect(code).toBe(1);
    expect(lines.join('\n')).toContain('was not written');
    expect(lines.length).toBeGreaterThan(2);
    expect(readFileSync(path.join(root, SAMPLE_PATH), 'utf8')).toBe('SENTINEL\n');
  });
});
