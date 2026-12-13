import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOCK_NAMES } from '@/contract/blocks';
import { ENTRY_TYPES } from '@/contract/entries';
import {
  TEMPLATES,
  codes,
  markdownFiles,
  validateFile,
  validateSource,
} from './test-support/fixtures.ts';

const entryTemplates = markdownFiles(join(TEMPLATES, 'entries'));
const blockTemplates = markdownFiles(join(TEMPLATES, 'blocks'));
const PROJECT = readFileSync(join(TEMPLATES, 'entries/project.md'), 'utf8');

describe('templates (content-model.md §9)', () => {
  it('has a template for every entry type and every block', () => {
    expect(entryTemplates).toHaveLength(ENTRY_TYPES.length);
    expect(blockTemplates).toHaveLength(BLOCK_NAMES.length);
    const names = blockTemplates.map((file) => validateFile(file).name);
    expect(new Set(names)).toEqual(new Set(BLOCK_NAMES));
  });

  it('parses and validates every entry template as a draft, with no errors or warnings', () => {
    for (const file of entryTemplates) {
      if (file.endsWith('build-log-entry.md')) continue; // a block pasted into a project: tested below
      const result = validateFile(file);
      expect(result.diagnostics, file).toEqual([]);
      for (const record of result.records) {
        if ('state' in record) expect(record.state, file).toBe('draft');
        expect(record.temp.length, file).toBeGreaterThan(0);
      }
    }
  });

  it('validates the build-log template when pasted into a project', () => {
    const snippet = readFileSync(join(TEMPLATES, 'entries/build-log-entry.md'), 'utf8');
    const result = validateSource(`${PROJECT}\n## Build log\n\n${snippet}`);
    expect(result.diagnostics).toEqual([]);
    const project = result.records[0];
    expect(project && 'buildLog' in project ? project.buildLog : []).toHaveLength(1);
  });

  it('validates every block template, whose only problem is its temp marker (blocks are always published)', () => {
    for (const file of blockTemplates) {
      const result = validateFile(file);
      expect(codes(result), file).toEqual(['SAFE-TEMP-MARKER']);
    }
  });

  it('cannot publish by accident: flipping a template to published fails on its temp markers', () => {
    const role = readFileSync(join(TEMPLATES, 'entries/role.md'), 'utf8');
    const result = validateSource(role.replace('state: draft', 'state: published'));
    expect(codes(result)).toEqual(['SAFE-TEMP-MARKER']);
  });

  it('has a README that explains how to add an entry', () => {
    const readme = readFileSync(join(TEMPLATES, 'README.md'), 'utf8');
    for (const step of [
      'Copy the template',
      'Pick the ID',
      'Fill in the fields',
      'Add photo URLs',
      'Preview locally',
      'Publish',
    ]) {
      expect(readme).toContain(step);
    }
  });
});
