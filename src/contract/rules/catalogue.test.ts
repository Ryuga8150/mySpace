import { describe, expect, it } from 'vitest';
import { RULES, enforcedNowRules, getRule, FORMAT_CODES } from './catalogue.ts';
import { splitTag, tag } from './tag.ts';

// content-model.md §7 (D-055, D-152): 22 error rules and 6 warnings.
// Errors: structure 3 + 4 type rules, identity 1, references 2, links 1, whole-site 2, lists 1,
// content safety 3, media 4 (3 URL rules + output copy), drafts 1 = 22.
// Warnings: unreachable link, role case-study count, role draft case studies, project cover,
// trip field notes, long summary = 6.
const EXPECTED_ERRORS = [
  'STRUCT-REQUIRED-FIELD',
  'STRUCT-NOT-USED-FIELD',
  'STRUCT-DATE-INVALID',
  'STRUCT-TICKET-CLOSED-FIELDS',
  'STRUCT-PROJECT-LEARNING-NOTE',
  'STRUCT-PROJECT-PROGRESS-STATUS',
  'STRUCT-DIAGRAM-DESCRIPTION',
  'ID-DUPLICATE',
  'REF-UNRESOLVED',
  'REF-DRAFT',
  'LINK-URL-SYNTAX',
  'SITE-FEATURED-PROJECT',
  'SITE-ROLE-NOW',
  'LIST-NOT-IN-LIST',
  'SAFE-TEMP-MARKER',
  'SAFE-PHONE-LIKE',
  'SAFE-ALT-TEXT',
  'MEDIA-URL-SYNTAX',
  'MEDIA-URL-HTTPS',
  'MEDIA-SHARING-PAGE',
  'MEDIA-OUTPUT-COPY',
  'DRAFT-IN-OUTPUT',
];
const EXPECTED_WARNINGS = [
  'WARN-LINK-UNREACHABLE',
  'WARN-ROLE-CASE-STUDY-COUNT',
  'WARN-ROLE-DRAFT-CASE-STUDIES',
  'WARN-PROJECT-NO-COVER',
  'WARN-TRIP-NO-FIELD-NOTES',
  'WARN-SUMMARY-LONG',
];

describe('rule catalogue (content-model.md §7)', () => {
  it('has every §7 error, with severity error', () => {
    const errors = RULES.filter((r) => r.severity === 'error').map((r) => r.id);
    expect(errors).toEqual(EXPECTED_ERRORS);
    expect(errors).toHaveLength(22);
  });

  it('has every §7 warning, with severity warning', () => {
    const warnings = RULES.filter((r) => r.severity === 'warning').map((r) => r.id);
    expect(warnings).toEqual(EXPECTED_WARNINGS);
    expect(warnings).toHaveLength(6);
  });

  it('has unique IDs and none that clash with a format code', () => {
    const ids = RULES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const code of FORMAT_CODES) expect(ids).not.toContain(code);
  });

  it('gives every rule a stage, an owner and a source', () => {
    for (const rule of RULES) {
      expect(['schema', 'cross-entry', 'output']).toContain(rule.stage);
      expect(['T2', 'T3', 'T5']).toContain(rule.owner);
      expect(rule.source).toContain('§7');
      expect(rule.summary.length).toBeGreaterThan(10);
    }
  });

  it('assigns owners by stage: T2 schema, T3 media URL rules, T5 everything else', () => {
    for (const rule of RULES) {
      if (rule.owner === 'T3')
        expect(rule.id.startsWith('MEDIA-URL') || rule.id === 'MEDIA-SHARING-PAGE').toBe(true);
      if (rule.owner === 'T2') expect(rule.stage).toBe('schema');
      if (rule.stage !== 'schema') expect(rule.owner).toBe('T5');
    }
  });

  it('counts the rules by owner', () => {
    const count = (owner: string) => RULES.filter((r) => r.owner === owner).length;
    expect({ T2: count('T2'), T3: count('T3'), T5: count('T5') }).toEqual({
      T2: 13,
      T3: 3,
      T5: 12,
    });
  });

  it('enforces exactly the schema-stage T2 and T3 rules now (13 + 3)', () => {
    const enforced = enforcedNowRules();
    expect(enforced.map((r) => r.id)).toEqual(
      RULES.filter((r) => r.stage === 'schema' && (r.owner === 'T2' || r.owner === 'T3')).map(
        (r) => r.id,
      ),
    );
    expect(enforced.filter((r) => r.owner === 'T2')).toHaveLength(13);
    expect(enforced.filter((r) => r.owner === 'T3')).toHaveLength(3);
    expect(RULES).toHaveLength(28);
  });

  it('looks rules up by ID', () => {
    expect(getRule('SITE-ROLE-NOW')?.stage).toBe('cross-entry');
    expect(getRule('NOPE')).toBeUndefined();
  });
});

describe('rule tags', () => {
  it('round-trips a tag without regular expressions', () => {
    expect(splitTag(tag('LINK-URL-SYNTAX', 'bad'))).toEqual({
      code: 'LINK-URL-SYNTAX',
      text: 'bad',
    });
    expect(splitTag('no tag here')).toBeUndefined();
    expect(splitTag('[] empty')).toBeUndefined();
  });
});
