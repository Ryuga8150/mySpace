import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from '../test-support/fixtures.ts';

/**
 * Node 26 runs TypeScript directly (type stripping), so the pipeline's CLI is plain `node file.ts` with no
 * runner package (PCR-m1_foundations, Shared hot spots). This proves it for the contract: a bare `node`
 * (no loader, no flags, no package other than the ones the contract itself imports) imports
 * `src/contract/index.ts`, validates a content fixture and the sample published document.
 */
function runNode(code: string) {
  return spawnSync(process.execPath, ['--input-type=module', '-e', code], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', NODE_ENV: 'test' },
  });
}

describe('Node runs the contract without a runner package', () => {
  it('imports the contract, validates a content fixture and the published sample', () => {
    const result = runNode(`
      import { readFileSync } from 'node:fs';
      import { validateContentFile, published } from './src/contract/index.ts';
      import { publishedSiteSchema, listPages } from './src/contract/published/index.ts';
      const source = readFileSync('fixtures/content/valid/roles/sample-role-now.md', 'utf8');
      const content = validateContentFile(source, 'sample-role-now.md');
      const doc = publishedSiteSchema.safeParse(JSON.parse(readFileSync('fixtures/published/sample-site.json', 'utf8')));
      console.log(JSON.stringify({
        contentErrors: content.diagnostics.filter((d) => d.severity === 'error').length,
        records: content.records.length,
        sampleValid: doc.success,
        pages: doc.success ? listPages(doc.data).length : 0,
        namespace: typeof published.publishedSiteSchema,
      }));
    `);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      contentErrors: 0,
      records: 1,
      sampleValid: true,
      pages: 12,
      namespace: 'object',
    });
  });
});
