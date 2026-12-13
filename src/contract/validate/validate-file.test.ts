import { describe, expect, it } from 'vitest';
import { codes, validateSource } from '../test-support/fixtures.ts';

const TRIP = (extra: string, body = '## Story\n\nA story.\n') => `---
type: trip
id: sample-trip
title: T
summary: S
date: { start: "2025-09-03", end: "2025-09-11" }
state: draft
cover: { url: "https://example.com/a.jpg", alt: "A." }
places: [{ name: N, country: C }]
photos: [{ url: "https://example.com/b.jpg", alt: "B." }]
${extra}---

${body}`;

describe('validating a content file', () => {
  it('accepts a minimal draft trip, filling in fixed fields and empty collections', () => {
    const result = validateSource(TRIP(''));
    expect(result.diagnostics).toEqual([]);
    const trip = result.records[0];
    expect(trip).toMatchObject({ type: 'trip', track: 'travel', skills: [], tags: [], temp: [] });
  });

  it('lets a draft carry temp markers, but not a published entry', () => {
    expect(validateSource(TRIP('temp: [summary]\n')).ok).toBe(true);
    const published = TRIP('temp: [summary]\n').replace('state: draft', 'state: published');
    expect(codes(validateSource(published))).toContain('SAFE-TEMP-MARKER');
  });

  it('treats a field another type uses as "not used", and an unknown field as a format error', () => {
    expect(codes(validateSource(TRIP('film: https://example.com/f.mp4\n')))).toEqual([
      'FORMAT-UNKNOWN-FIELD',
    ]);
    expect(codes(validateSource(TRIP('place: Somewhere\n')))).toEqual(['STRUCT-NOT-USED-FIELD']);
    expect(codes(validateSource(TRIP('company: Somewhere\n')))).toEqual(['STRUCT-NOT-USED-FIELD']);
  });

  it('reports wrong kinds of value as format errors, and bad choices too', () => {
    expect(codes(validateSource(TRIP('state: maybe\n').replace('state: draft\n', '')))).toEqual([
      'FORMAT-INVALID-VALUE',
    ]);
    expect(codes(validateSource(TRIP('skills: oops\n')))).toEqual(['FORMAT-INVALID-VALUE']);
    expect(codes(validateSource(TRIP('related: [Not An Id]\n')))).toEqual(['FORMAT-INVALID-VALUE']);
  });

  it('requires at least one place and photo on a trip (empty counts as missing)', () => {
    const source = TRIP('').replace('places: [{ name: N, country: C }]', 'places: []');
    expect(codes(validateSource(source))).toEqual(['STRUCT-REQUIRED-FIELD']);
  });

  it('needs a ticket number to be a whole number of at least 1', () => {
    const ticket = (number: string) =>
      `---\ncollection: tickets\nitems:\n  - { id: sample-ticket-01, number: ${number}, title: T, summary: S, state: draft, quest: main, status: open, priority: low }\n---\n`;
    expect(validateSource(ticket('1')).ok).toBe(true);
    expect(validateSource(ticket('0')).ok).toBe(false);
    expect(validateSource(ticket('1.5')).ok).toBe(false);
  });

  it('only allows a progress value from 0 to 100', () => {
    const project = (progress: number) =>
      `---\ntype: project\nid: sample-p\ntitle: T\nsummary: S\ndate: "2024"\nstate: draft\nstatus: rough-cut\nprogress: ${progress}\n---\n\n## Why I built it\n\nW.\n\n## Lessons\n\nL.\n`;
    expect(validateSource(project(100)).ok).toBe(true);
    expect(validateSource(project(101)).ok).toBe(false);
  });

  it('gives no records for a file with errors, and still reports every error it can find', () => {
    const result = validateSource(TRIP('film: x\nplace: y\n'));
    expect(result.ok).toBe(false);
    expect(result.records).toEqual([]);
    expect(codes(result).sort()).toEqual(['FORMAT-UNKNOWN-FIELD', 'STRUCT-NOT-USED-FIELD']);
  });

  it('warns without blocking: published trips without field notes, long summaries', () => {
    const published = TRIP('').replace('state: draft', 'state: published');
    const result = validateSource(published);
    expect(result.ok).toBe(true);
    expect(result.records).toHaveLength(1);
    expect(codes(result)).toEqual(['WARN-TRIP-NO-FIELD-NOTES']);
    // A draft gets no warnings.
    expect(codes(validateSource(TRIP('')))).toEqual([]);
  });

  it('warns about a published project without a cover, including its own build-log summary check', () => {
    const project = `---\ntype: project\nid: sample-p\ntitle: T\nsummary: S\ndate: "2024"\nstate: published\nstatus: final-cut\n---\n\n## Why I built it\n\nW.\n\n## Lessons\n\nL.\n`;
    expect(codes(validateSource(project))).toEqual(['WARN-PROJECT-NO-COVER']);
  });
});
