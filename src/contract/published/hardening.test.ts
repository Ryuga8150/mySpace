import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from '../test-support/fixtures.ts';
import { absoluteUrl, isHttpsOrigin } from './addresses.ts';
import { previewSiteSchema, publishedSiteSchema } from './document.ts';
import { isPublicLinkUrl } from './link-url.ts';
import { richTextSchema } from './rich-text.ts';

/** A JSON document edited freely by the tests below. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any;

const sample = (): Loose =>
  JSON.parse(readFileSync(join(REPO_ROOT, 'fixtures/published/sample-site.json'), 'utf8'));
const para = (...children: unknown[]) => [{ type: 'paragraph', children }];
const text = (value: string) => ({ type: 'text', value });
const link = (url: string, ...children: unknown[]) => ({ type: 'link', url, children });
const valid = (
  doc: Loose,
  schema: typeof publishedSiteSchema | typeof previewSiteSchema = publishedSiteSchema,
) => schema.safeParse(doc).success;
const messages = (doc: Loose) => {
  const result = publishedSiteSchema.safeParse(doc);
  return result.success ? '' : result.error.issues.map((i) => i.message).join('\n');
};

describe('public link addresses (D-010)', () => {
  it('accepts https and mailto only', () => {
    for (const url of [
      'https://example.com',
      'https://example.com/a?b=1#c',
      'HTTPS://EXAMPLE.COM/x',
      'mailto:someone@example.com',
      'mailto:someone@example.com?subject=hi',
    ]) {
      expect(isPublicLinkUrl(url), url).toBe(true);
    }
    for (const url of [
      'tel:+10000000000',
      'TEL:123',
      'sms:123',
      'http://example.com',
      'javascript:alert(1)',
      'data:text/plain,x',
      'ftp://example.com',
      'file:///etc/passwd',
      '//example.com',
      '/relative',
      'example.com',
      'https://',
      'https:///path',
      'https://user@example.com',
      'https://user:pass@example.com',
      'https://@example.com',
      'https://exa mple.com',
      'https://example.com/a b',
      'https://example.com\\a',
      'https://example.com/\u0000',
      'https://example.com/\u0007',
      'https://example.com/\u007f',
      'https://example.com/\n',
      'mailto:',
      'mailto: x@example.com',
      '',
    ]) {
      expect(isPublicLinkUrl(url), JSON.stringify(url)).toBe(false);
    }
  });

  it('applies to the résumé link, every contact value and every links[].url, in PUBLIC and PREVIEW', () => {
    const places: [string, (d: Loose) => void][] = [
      ['resume', (d) => (d.site.resumeUrl = 'tel:+10000000000')],
      ['email', (d) => (d.site.contact.email = 'tel:+10000000000')],
      ['linkedin', (d) => (d.site.contact.linkedin = 'http://example.com/x')],
      ['github', (d) => (d.site.contact.github = 'javascript:alert(1)')],
      ['leetcode', (d) => (d.site.contact.leetcode = 'https://u:p@example.com/x')],
      ['role link', (d) => (d.pages.timeline.rows[0].links[0].url = 'http://example.com')],
      ['card link', (d) => (d.pages.workbench.shelves[0].projects[0].links[0].url = 'tel:123')],
      ['project page link', (d) => (d.projects[0].project.links[1].url = 'ftp://example.com')],
      ['trip page link', (d) => (d.trips[0].links = [{ label: 'x', url: 'tel:123' }])],
    ];
    for (const [name, change] of places) {
      const doc = sample();
      change(doc);
      expect(valid(doc), name).toBe(false);
      const preview = {
        ...doc,
        build: { ...doc.build, mode: 'preview' },
        preview: { drafts: [], temp: [] },
      };
      expect(valid(preview, previewSiteSchema), `${name} (preview)`).toBe(false);
    }
  });

  it('accepts a mailto: contact value', () => {
    const doc = sample();
    doc.site.contact.email = 'mailto:someone@example.com';
    expect(valid(doc)).toBe(true);
  });
});

describe('enforced order', () => {
  it('tickets run ascending by number, each number once', () => {
    const reversed = sample();
    reversed.pages['whats-next'].tickets.reverse();
    expect(valid(reversed)).toBe(false);
    const swapped = sample();
    const [a, b, c] = swapped.pages['whats-next'].tickets;
    swapped.pages['whats-next'].tickets = [b, a, c];
    expect(messages(swapped)).toMatch(/ascending order of number/);
    const duplicate = sample();
    duplicate.pages['whats-next'].tickets.push(
      structuredClone(duplicate.pages['whats-next'].tickets[2]),
    );
    expect(valid(duplicate)).toBe(false);
  });

  it('shelves run final cut, rough cut, test footage, drawer', () => {
    const doc = sample();
    doc.pages.workbench.shelves.reverse();
    expect(messages(doc)).toMatch(/order final cut, rough cut, test footage, drawer/);
    const gap = sample();
    gap.pages.workbench.shelves.splice(1, 1); // a missing shelf is fine
    expect(valid(gap)).toBe(true);
  });

  it('build logs run newest first', () => {
    const page = sample();
    page.projects[0].buildLog.reverse();
    expect(messages(page)).toMatch(/newest first/);
    const workbench = sample();
    workbench.pages.workbench.featured.buildLog.reverse();
    expect(messages(workbench)).toMatch(/newest first/);
  });

  it('does not check the Timeline order (the pipeline sorts it)', () => {
    const doc = sample();
    doc.pages.timeline.rows.reverse();
    expect(valid(doc)).toBe(true);
  });
});

describe('uniqueness', () => {
  it('fails a duplicate anchor on a page', () => {
    const doc = sample();
    doc.pages.timeline.rows.push(structuredClone(doc.pages.timeline.rows[1]));
    expect(messages(doc)).toMatch(/appears twice on \/timeline/);
    const log = sample();
    log.projects[0].buildLog.push(structuredClone(log.projects[0].buildLog[0]));
    expect(messages(log)).toMatch(/appears twice on \/projects\/sample-project-featured/);
    const caseStudy = sample();
    caseStudy.pages.timeline.rows[0].caseStudies.push(
      structuredClone(caseStudy.pages.timeline.rows[0].caseStudies[0]),
    );
    expect(valid(caseStudy)).toBe(false);
  });

  it('fails a duplicate entry in a list that has none', () => {
    const dupes: [string, (d: Loose) => void][] = [
      [
        'timeline project row',
        (d) => d.pages.timeline.rows.push(structuredClone(d.pages.timeline.rows[4])),
      ],
      ['teaser', (d) => d.pages.home.teaser.push(structuredClone(d.pages.home.teaser[0]))],
      [
        'trip card',
        (d) => d.pages['beyond-work'].trips.push(structuredClone(d.pages['beyond-work'].trips[0])),
      ],
      [
        'shelf project',
        (d) =>
          d.pages.workbench.shelves[0].projects.push(
            structuredClone(d.pages.workbench.shelves[0].projects[0]),
          ),
      ],
    ];
    for (const [name, change] of dupes) {
      const doc = sample();
      change(doc);
      expect(valid(doc), name).toBe(false);
    }
  });
});

describe('links inside prose', () => {
  const inTimeline = (doc: Loose, url: string) => {
    doc.pages.timeline.rows[0].caseStudies[0].problem = para(link(url, text('x')));
    return doc;
  };

  it('resolve like addresses do', () => {
    for (const url of [
      '/projects/sample-project-featured',
      '/timeline#sample-moment-one',
      '/projects/sample-project-featured#sample-project-featured-log-2024-04-12',
      '#sample-case-study-two', // a bare fragment: an anchor on the page it sits in
      'https://example.com/x',
      'mailto:someone@example.com',
    ]) {
      expect(valid(inTimeline(sample(), url)), url).toBe(true);
    }
    for (const [url, message] of [
      ['/projects/nope', /not a page in this document/],
      ['/nope', /not a page in this document/],
      ['/timeline#nope', /not an anchor on \/timeline/],
      ['#nope', /not an anchor on \/timeline/],
      ['#sample-ticket-01', /not an anchor on \/timeline/], // exists, but on another page
    ] as const) {
      expect(messages(inTimeline(sample(), url)), url).toMatch(message);
    }
  });

  it('resolve a bare fragment against the project and trip page they sit in', () => {
    const project = sample();
    project.projects[0].whyIBuiltIt = para(
      link('#sample-project-featured-log-2024-05-20', text('x')),
    );
    expect(valid(project)).toBe(true);
    project.projects[0].whyIBuiltIt = para(link('#sample-case-study-one', text('x')));
    expect(valid(project)).toBe(false);
    const trip = sample();
    trip.trips[0].story = para(link('#anything', text('x')));
    expect(valid(trip)).toBe(false);
  });

  it('cannot nest one link inside another, at any depth', () => {
    const inner = link('https://example.com/b', text('b'));
    expect(richTextSchema.safeParse(para(link('https://example.com/a', inner))).success).toBe(
      false,
    );
    const deep = para(link('https://example.com/a', { type: 'strong', children: [inner] }));
    expect(richTextSchema.safeParse(deep).success).toBe(false);
    const sideBySide = para(
      link('https://example.com/a', text('a')),
      link('https://example.com/b', text('b')),
    );
    expect(richTextSchema.safeParse(sideBySide).success).toBe(true);
    const inList = [{ type: 'list', ordered: false, items: [para(link('/', inner))] }];
    expect(richTextSchema.safeParse(inList).success).toBe(false);
  });

  it('reject control characters, spaces and backslashes in a link address', () => {
    for (const url of [
      'https://example.com/\u0000',
      'https://example.com/\u001f',
      '/a\u007fb',
      '/a b',
      '#a\tb',
      '/a\\b',
    ]) {
      expect(
        richTextSchema.safeParse(para(link(url, text('x')))).success,
        JSON.stringify(url),
      ).toBe(false);
    }
  });
});

describe('build.origin and absoluteUrl', () => {
  it('is required, and an https origin with no path, query or fragment', () => {
    const missing = sample();
    delete missing.build.origin;
    expect(valid(missing)).toBe(false);
    for (const origin of [
      'https://example.com/',
      'https://example.com/path',
      'https://example.com?x=1',
      'https://example.com#x',
      'http://example.com',
      'https://user@example.com',
      'https://EXAMPLE.com',
      'example.com',
      '',
    ]) {
      const doc = sample();
      doc.build.origin = origin;
      expect(valid(doc), origin).toBe(false);
    }
    for (const origin of [
      'https://example.com',
      'https://example.com:8443',
      'https://staging.example.com',
    ]) {
      const doc = sample();
      doc.build.origin = origin;
      expect(valid(doc), origin).toBe(true);
    }
  });

  it('is also required in a PREVIEW document', () => {
    const preview = sample();
    preview.build.mode = 'preview';
    preview.preview = { drafts: [], temp: [] };
    expect(valid(preview, previewSiteSchema)).toBe(true);
    delete preview.build.origin;
    expect(valid(preview, previewSiteSchema)).toBe(false);
  });

  it('joins an origin and a path', () => {
    expect(isHttpsOrigin('https://example.com')).toBe(true);
    expect(isHttpsOrigin('https://example.com/')).toBe(false);
    expect(absoluteUrl('https://example.com', '/')).toBe('https://example.com/');
    expect(absoluteUrl('https://example.com', '/projects/plura')).toBe(
      'https://example.com/projects/plura',
    );
    expect(absoluteUrl('https://example.com', '/timeline#a-b')).toBe(
      'https://example.com/timeline#a-b',
    );
    expect(() => absoluteUrl('https://example.com/', '/x')).toThrow();
    expect(() => absoluteUrl('https://example.com', 'x')).toThrow();
    expect(() => absoluteUrl('https://example.com', '//evil.example/x')).toThrow();
  });
});
