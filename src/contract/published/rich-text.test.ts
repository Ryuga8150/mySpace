import { describe, expect, it } from 'vitest';
import { publishedSiteSchema } from './document.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPO_ROOT } from '../test-support/fixtures.ts';
import { isAllowedLinkUrl, richTextSchema } from './rich-text.ts';

const t = (value: string) => ({ type: 'text', value });
const para = (...children: unknown[]) => ({ type: 'paragraph', children });
const ok = (value: unknown) => richTextSchema.safeParse(value).success;

describe('richText', () => {
  it('accepts every block and inline node', () => {
    const doc = [
      para(
        t('plain '),
        { type: 'emphasis', children: [t('em')] },
        { type: 'strong', children: [{ type: 'delete', children: [t('both')] }] },
        { type: 'inlineCode', value: 'x = 1' },
        { type: 'break' },
        { type: 'link', url: 'https://example.com/a', children: [t('site')] },
        { type: 'link', url: 'mailto:someone@example.com', children: [t('mail')] },
        { type: 'link', url: '/projects/sample-project-featured', children: [t('page')] },
        { type: 'link', url: '#top', children: [t('top')] },
      ),
      { type: 'heading', level: 3, children: [t('Sub')] },
      { type: 'heading', level: 4, children: [t('Sub-sub')] },
      {
        type: 'list',
        ordered: true,
        items: [[para(t('one')), { type: 'list', ordered: false, items: [[para(t('nested'))]] }]],
      },
      { type: 'blockquote', children: [para(t('quoted'))] },
      { type: 'code', lang: 'ts', value: 'const a = 1;' },
      { type: 'code', value: 'no language' },
      { type: 'thematicBreak' },
    ];
    expect(richTextSchema.safeParse(doc).error?.issues ?? []).toEqual([]);
    expect(JSON.parse(JSON.stringify(richTextSchema.parse(doc)))).toEqual(doc);
  });

  it('needs at least one block', () => {
    expect(ok([])).toBe(false);
  });

  it('rejects a raw HTML node', () => {
    expect(ok([{ type: 'html', value: '<b>x</b>' }])).toBe(false);
    expect(ok([para({ type: 'html', value: '<script>x</script>' })])).toBe(false);
  });

  it('rejects an image node', () => {
    expect(ok([para({ type: 'image', url: 'https://example.com/a.png', alt: 'x' })])).toBe(false);
  });

  it('rejects unknown node types, extra fields and headings outside levels 3 and 4', () => {
    expect(ok([{ type: 'table', children: [] }])).toBe(false);
    expect(ok([para({ type: 'footnoteReference', identifier: '1' })])).toBe(false);
    expect(ok([{ ...para(t('x')), extra: true }])).toBe(false);
    expect(ok([{ type: 'heading', level: 2, children: [t('x')] }])).toBe(false);
    expect(ok([{ type: 'heading', level: 5, children: [t('x')] }])).toBe(false);
  });

  it('rejects links that are not https:, mailto: or site-relative', () => {
    for (const url of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,x',
      'http://example.com',
      'ftp://example.com',
      '//example.com/x',
      'example.com',
      'https://',
      'mailto:',
      '#',
      '',
      '/a b',
    ]) {
      expect(ok([para({ type: 'link', url, children: [t('x')] })]), url).toBe(false);
      expect(isAllowedLinkUrl(url), url).toBe(false);
    }
  });

  it('is used for every prose field of the sample document, and for no other value', () => {
    const doc = JSON.parse(
      readFileSync(join(REPO_ROOT, 'fixtures/published/sample-site.json'), 'utf8'),
    );
    expect(publishedSiteSchema.safeParse(doc).success).toBe(true);
    const timelineRole = doc.pages.timeline.rows[0];
    expect(timelineRole.caseStudies[0].constraints[0].type).toBe('list');
    doc.pages.timeline.rows[0].caseStudies[0].problem = 'A plain string';
    expect(publishedSiteSchema.safeParse(doc).success).toBe(false);
    for (const [where, change] of [
      ['project why', (d: typeof doc) => (d.projects[0].whyIBuiltIt = 'text')],
      ['project lessons', (d: typeof doc) => (d.projects[0].lessons = 'text')],
      ['trip story', (d: typeof doc) => (d.trips[0].story = 'text')],
      ['build-log changed', (d: typeof doc) => (d.projects[0].buildLog[0].changed = 'text')],
      ['build-log next', (d: typeof doc) => (d.projects[0].buildLog[1].next = 'text')],
    ] as const) {
      const fresh = JSON.parse(
        readFileSync(join(REPO_ROOT, 'fixtures/published/sample-site.json'), 'utf8'),
      );
      change(fresh);
      expect(publishedSiteSchema.safeParse(fresh).success, where).toBe(false);
    }
  });
});
