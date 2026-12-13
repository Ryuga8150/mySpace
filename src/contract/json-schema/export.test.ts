import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { exportContractJsonSchema, toStrictJsonSchema } from './export.ts';

describe('JSON Schema export (D-140)', () => {
  const exported = exportContractJsonSchema();

  it('exports all 8 entry types and all 11 blocks', () => {
    const entries = exported.entry as { oneOf?: unknown[]; anyOf?: unknown[] };
    const blocks = exported.block as { oneOf?: unknown[]; anyOf?: unknown[] };
    expect((entries.oneOf ?? entries.anyOf)?.length).toBe(8);
    expect((blocks.oneOf ?? blocks.anyOf)?.length).toBe(11);
  });

  it('writes strict objects: unknown and "not used" fields are not allowed', () => {
    const text = JSON.stringify(exported.entry);
    expect(text).toContain('"additionalProperties":false');
    expect(text).not.toContain('"additionalProperties":true');
  });

  it('keeps the structure: required fields, enums and constants', () => {
    const text = JSON.stringify(exported.entry);
    expect(text).toContain('"required"');
    expect(text).toContain('"const":"role"');
    expect(text).toContain('"final-cut"');
  });

  it('lists every check JSON Schema cannot express, and marks the node it is on', () => {
    const rules = new Set(exported.unexpressedChecks.map((c) => c.rule));
    for (const rule of [
      'STRUCT-TICKET-CLOSED-FIELDS',
      'STRUCT-PROJECT-LEARNING-NOTE',
      'STRUCT-PROJECT-PROGRESS-STATUS',
      'STRUCT-DATE-INVALID',
      'SAFE-ALT-TEXT',
      'MEDIA-URL-SYNTAX',
      'MEDIA-URL-HTTPS',
      'MEDIA-SHARING-PAGE',
      'SAFE-TEMP-MARKER',
    ]) {
      expect(rules, rule).toContain(rule);
    }
    expect(JSON.stringify(exported.entry)).toContain('"x-contract-checks"');
    expect(JSON.stringify(exported.block)).toContain('"x-contract-checks"');
    for (const check of exported.unexpressedChecks) expect(check.at).not.toBe('/');
  });

  it('lists the rules JSON Schema never reproduces: those that need other files or the output', () => {
    expect(exported.pipelineRules.length).toBeGreaterThan(0);
    for (const rule of exported.pipelineRules) expect(rule.stage).not.toBe('schema');
    expect(exported.pipelineRules.map((r) => r.id)).toContain('ID-DUPLICATE');
  });

  it('fails on a feature JSON Schema cannot represent', () => {
    expect(() => toStrictJsonSchema(z.object({ when: z.date() }))).toThrow();
    expect(() =>
      toStrictJsonSchema(z.object({ n: z.string().transform((s) => s.length) })),
    ).toThrow(/transform/i);
  });

  it('fails on a refinement that is not a named contract rule, instead of dropping it silently', () => {
    const schema = z.object({ n: z.number().refine((n) => n % 2 === 0) });
    expect(() => toStrictJsonSchema(schema, 'test')).toThrow(/without a contract rule ID/);
  });
});
