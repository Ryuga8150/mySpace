import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOCK_NAMES } from '@/contract/blocks';
import { ENTRY_TYPES } from '@/contract/entries';
import { RULES, getRule } from '@/contract/rules';
import {
  FORMAT_FIXTURES,
  RULE_FIXTURES,
  VALID_FIXTURES,
  markdownFiles,
  subfolders,
  validateFile,
} from './test-support/fixtures.ts';

describe('valid sample content (fixtures/content/valid)', () => {
  const results = markdownFiles(VALID_FIXTURES).map(validateFile);

  it('has no errors or warnings in any file', () => {
    expect(results.length).toBeGreaterThan(20);
    for (const result of results) {
      expect(result.diagnostics, result.file).toEqual([]);
      expect(result.ok, result.file).toBe(true);
    }
  });

  it('has a published sample of every entry type', () => {
    const records = results.flatMap((r) => r.records);
    const types = new Set<string>();
    for (const record of records) {
      if ('type' in record) {
        types.add(record.type);
        expect(record.state, record.id).toBe('published');
        expect(record.id.startsWith('sample-'), record.id).toBe(true);
        if (record.type === 'project') {
          for (const log of record.buildLog) {
            types.add(log.type);
            expect(log.id.startsWith('sample-')).toBe(true);
          }
        }
      }
    }
    expect([...types].sort()).toEqual([...ENTRY_TYPES].sort());
  });

  it('has a sample of every block, and of every section page', () => {
    const blocks = results.flatMap((r) => r.records).filter((r) => 'block' in r);
    expect(new Set(blocks.map((b) => b.block))).toEqual(new Set(BLOCK_NAMES));
    const sections = blocks.filter((b) => b.block === 'section-page').map((b) => b.section);
    expect(sections.sort()).toEqual([
      'beyond-work',
      'home',
      'not-found',
      'timeline',
      'whats-next',
      'workbench',
    ]);
  });

  it('has no temp markers', () => {
    for (const record of results.flatMap((r) => r.records)) expect(record.temp).toEqual([]);
  });
});

describe('rule fixtures (fixtures/content/rules)', () => {
  const folders = subfolders(RULE_FIXTURES);

  it('has one folder per content-level rule, and only those', () => {
    const expected = RULES.filter((r) => r.stage !== 'output').map((r) => r.id);
    expect(folders).toEqual([...expected].sort());
  });

  for (const folder of folders) {
    const rule = getRule(folder);
    describe(folder, () => {
      const files = markdownFiles(join(RULE_FIXTURES, folder));

      it('has files, each labelled with the rule ID and marked synthetic', () => {
        expect(files.length).toBeGreaterThan(0);
        for (const file of files) {
          const text = readFileSync(file, 'utf8');
          expect(text, file).toContain(folder);
          expect(text, file).toContain('SYNTHETIC');
          expect(text, file).not.toMatch(/@/);
        }
      });

      if (rule?.stage === 'schema' && (rule.owner === 'T2' || rule.owner === 'T3')) {
        it(`every file triggers ${folder}, and nothing else`, () => {
          for (const file of files) {
            const result = validateFile(file);
            const codes = result.diagnostics.map((d) => d.code);
            expect(codes, file).toContain(folder);
            expect(new Set(codes), file).toEqual(new Set([folder]));
            if (rule.severity === 'error') {
              expect(result.ok, file).toBe(false);
              expect(result.diagnostics.every((d) => d.severity === 'error')).toBe(true);
            } else {
              // A warning never blocks.
              expect(result.ok, file).toBe(true);
              expect(result.diagnostics.every((d) => d.severity === 'warning')).toBe(true);
            }
          }
        });
      } else {
        it('is made of files that each pass the schemas (the rule needs other files: T5)', () => {
          for (const file of files) {
            const result = validateFile(file);
            expect(
              result.diagnostics.filter((d) => d.severity === 'error'),
              file,
            ).toEqual([]);
            expect(result.ok, file).toBe(true);
          }
        });
      }
    });
  }
});

describe('format fixtures (fixtures/content/format)', () => {
  // FORMAT-* codes say a file could not be understood. They aren't content-model.md section 7 rules.
  it('has a fixture for the ticket ID check, and each file triggers it', () => {
    expect(subfolders(FORMAT_FIXTURES)).toEqual(['FORMAT-TICKET-ID']);
    for (const file of markdownFiles(join(FORMAT_FIXTURES, 'FORMAT-TICKET-ID'))) {
      const text = readFileSync(file, 'utf8');
      expect(text).toContain('SYNTHETIC');
      const result = validateFile(file);
      expect(new Set(result.diagnostics.map((d) => d.code)), file).toEqual(
        new Set(['FORMAT-TICKET-ID']),
      );
      expect(result.ok).toBe(false);
    }
  });
});

describe('rule fixtures with more than one case', () => {
  it('keeps SITE-FEATURED-PROJECT cases in sub-folders: two featured, and none featured', () => {
    const base = join(RULE_FIXTURES, 'SITE-FEATURED-PROJECT');
    expect(subfolders(base)).toEqual(['none-featured', 'two-featured']);
    const featuredPublished = (folder: string) =>
      markdownFiles(join(base, folder))
        .flatMap((file) => [...validateFile(file).records])
        .filter(
          (r) => 'type' in r && r.type === 'project' && r.state === 'published' && r.featured,
        );
    expect(featuredPublished('two-featured')).toHaveLength(2);
    expect(featuredPublished('none-featured')).toHaveLength(0);
  });
});
