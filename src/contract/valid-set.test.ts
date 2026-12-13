import { describe, expect, it } from 'vitest';
import type { ContentRecord } from '@/contract/validate';
import { VALID_FIXTURES, markdownFiles, validateFile } from './test-support/fixtures.ts';

/**
 * A guard on the sample content itself: it should satisfy the cross-entry rules (T5 implements those
 * rules for real; this is only a small check that the fixtures are coherent, so T5 can rely on them).
 */
describe('valid sample content is coherent across files', () => {
  const records: ContentRecord[] = markdownFiles(VALID_FIXTURES).flatMap((f) => [
    ...validateFile(f).records,
  ]);
  const entries = records.filter((r) => 'type' in r);
  const blocks = records.filter((r) => 'block' in r);
  const nested = entries.flatMap((e) => (e.type === 'project' ? e.buildLog : []));
  const everyEntry = [...entries, ...nested];
  const byId = new Map(everyEntry.map((e) => [e.id, e]));

  it('has unique IDs, including nested build-log entries', () => {
    expect(byId.size).toBe(everyEntry.length);
  });

  it('has exactly one featured published project and at most one role ending in now', () => {
    const featured = entries.filter(
      (e) => e.type === 'project' && e.featured && e.state === 'published',
    );
    expect(featured).toHaveLength(1);
    const now = entries.filter(
      (e) => e.type === 'role' && typeof e.date === 'object' && e.date.end === 'now',
    );
    expect(now.length).toBeLessThanOrEqual(1);
  });

  it('resolves every reference to a published entry', () => {
    const refs: string[] = [];
    for (const e of everyEntry) refs.push(...e.related);
    for (const e of entries) {
      if (e.type === 'role') refs.push(...e.caseStudies);
      if (e.type === 'case-study') refs.push(e.role);
      if (e.type === 'ticket' && e.closedBy) refs.push(e.closedBy);
      if (e.type === 'education')
        refs.push(...e.highlights.flatMap((h) => (h.entry ? [h.entry] : [])));
    }
    for (const b of blocks) {
      if (b.block === 'exhibits') refs.push(...Object.values(b.slots).map((s) => s.entry));
    }
    expect(refs.length).toBeGreaterThan(5);
    for (const ref of refs) {
      expect(byId.get(ref)?.state, ref).toBe('published');
    }
  });

  it('only uses skills and tags from the shared lists, and the toolbox groups too', () => {
    const skills = new Set(blocks.flatMap((b) => (b.block === 'skills-list' ? b.skills : [])));
    const tags = new Set(blocks.flatMap((b) => (b.block === 'tags-list' ? b.tags : [])));
    for (const e of everyEntry) {
      for (const s of e.skills) expect(skills.has(s), s).toBe(true);
      for (const t of e.tags) expect(tags.has(t), t).toBe(true);
    }
    for (const b of blocks) {
      if (b.block === 'toolbox-order') {
        for (const g of b.groups) for (const s of g.skills) expect(skills.has(s), s).toBe(true);
      }
    }
  });
});
