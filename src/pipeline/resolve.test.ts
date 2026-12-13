/* eslint-disable @typescript-eslint/no-explicit-any -- the tests read the resolved document loosely */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { published } from '../contract/index.ts';
import { checkFiles } from './check.ts';
import { convertProse } from './prose.ts';
import { resolveContent, type ResolveOptions } from './resolve.ts';
import { REPO_ROOT, validFiles, validFilesWith } from './test-support.ts';
import type { SourceFile } from './load.ts';

const PUBLIC: ResolveOptions = {
  mode: 'public',
  origin: 'https://example.com',
  sampleData: true,
  phase: 'pre-content',
};
const PREVIEW: ResolveOptions = { ...PUBLIC, mode: 'preview' };

function resolveFiles(files: SourceFile[], options: ResolveOptions = PUBLIC) {
  const checked = checkFiles(files);
  expect(checked.errors).toEqual([]);
  return resolveContent(checked.set, options);
}

const doc = (files: SourceFile[], options?: ResolveOptions): any => {
  const result = resolveFiles(files, options);
  expect(result.findings.filter((f) => f.severity === 'error')).toEqual([]);
  return result.document;
};

describe('resolving the valid fixtures', () => {
  it('produces a document that validates against the public schema', () => {
    const result = resolveFiles(validFiles());
    expect(result.document).toBeDefined();
    expect(published.publishedSiteSchema.safeParse(result.document).success).toBe(true);
    expect(result.findings).toEqual([]);
  });

  it('matches the hand-written sample T6 develops against, field for field', () => {
    const sample = JSON.parse(
      readFileSync(join(REPO_ROOT, 'fixtures/published/sample-site.json'), 'utf8'),
    );
    expect(JSON.parse(JSON.stringify(resolveFiles(validFiles()).document))).toEqual(sample);
  });

  it('lists every canonical page (sections, projects, trips)', () => {
    const pages = published.listPages(resolveFiles(validFiles()).document!).map((p) => p.path);
    expect(pages).toEqual([
      '/',
      '/workbench',
      '/timeline',
      '/beyond-work',
      '/whats-next',
      '/projects/sample-project-featured',
      '/projects/sample-project-learning',
      '/projects/sample-project-drawer',
      '/trips/sample-trip',
    ]);
  });

  it('is JSON only: no undefined, no null, no state, no temp', () => {
    const text = JSON.stringify(resolveFiles(validFiles()).document);
    expect(text).not.toContain('null');
    expect(text).not.toContain('"state"');
    expect(text).not.toContain('"temp"');
    expect(text).not.toContain('confidential');
    expect(text).not.toContain('reviewedNumberExceptions');
  });
});

describe('derived content', () => {
  it('orders the Timeline newest first, "now" first', () => {
    const rows = doc(validFiles()).pages.timeline.rows.map((r: any) => r.id);
    expect(rows).toEqual([
      'sample-role-now',
      'sample-moment-two',
      'sample-moment-one',
      'sample-trip',
      'sample-project-featured',
      'sample-education',
      'sample-project-learning',
      'sample-project-drawer',
    ]);
  });

  it('puts the first three Timeline rows in the teaser', () => {
    expect(doc(validFiles()).pages.home.teaser.map((t: any) => t.id)).toEqual([
      'sample-role-now',
      'sample-moment-two',
      'sample-moment-one',
    ]);
  });

  it('builds the hero sub-line from the role that ends in "now", and leaves role and company out without one', () => {
    expect(doc(validFiles()).pages.home.hero.subLine).toEqual({
      name: 'Sample Owner',
      role: 'Sample Job Title',
      company: 'Sample Company',
      place: 'Sample City',
    });
    const noNow = validFilesWith({
      replace: { 'sample-role-now.md': (t) => t.replace('end: now', 'end: "2025-01"') },
    });
    expect(doc(noNow).pages.home.hero.subLine).toEqual({ name: 'Sample Owner' });
  });

  it('derives the toolbox from the skills in use, grouped as the toolbox order says', () => {
    expect(doc(validFiles()).pages.timeline.toolbox).toEqual([
      { name: 'Sample group one', skills: ['Sample Skill A', 'Sample Skill B'] },
      { name: 'Sample group two', skills: ['Sample Skill C'] },
    ]);
  });

  it('puts skills the toolbox order does not group into a trailing "Other" group, and drops unused ones', () => {
    const files = validFilesWith({
      replace: {
        'skills-list.md': (t) => t.replace('skills:\n', 'skills:\n  - Sample Skill D\n'),
        'sample-moment.md': (t) => t,
        'moments.md': (t) =>
          t.replace(
            '    tags:\n      - sample personal',
            '    skills:\n      - Sample Skill D\n    tags:\n      - sample personal',
          ),
        'toolbox-order.md': (t) =>
          t.replace('      - Sample Skill C\n', '      - Sample Skill C\n      - Sample Skill D\n'),
      },
    });
    // Skill D is grouped here, so the "Other" case needs a second, ungrouped skill.
    expect(doc(files).pages.timeline.toolbox.at(-1).skills).toContain('Sample Skill D');
    const ungrouped = validFilesWith({
      replace: {
        'skills-list.md': (t) => t.replace('skills:\n', 'skills:\n  - Sample Skill E\n'),
        'moments.md': (t) =>
          t.replace(
            '    tags:\n      - sample personal',
            '    skills:\n      - Sample Skill E\n    tags:\n      - sample personal',
          ),
      },
    });
    expect(doc(ungrouped).pages.timeline.toolbox.at(-1)).toEqual({
      name: 'Other',
      skills: ['Sample Skill E'],
    });
  });

  it('derives the map places: the home location first, then each trip place once', () => {
    const places = doc(validFiles()).pages['beyond-work'].places;
    expect(places).toEqual([
      { name: 'Sample City', home: true, trips: [] },
      {
        name: 'Sample City',
        country: 'Sampleland',
        home: false,
        trips: [
          { id: 'sample-trip', type: 'trip', title: 'Sample trip', href: '/trips/sample-trip' },
        ],
      },
    ]);
  });

  it('resolves exhibits, closed-by and highlight references to {id, type, title, href}', () => {
    const d = doc(validFiles());
    expect(d.pages.home.exhibits.project.entry).toMatchObject({
      id: 'sample-project-featured',
      href: '/projects/sample-project-featured',
    });
    expect(d.pages['whats-next'].tickets[0].closedBy).toEqual({
      id: 'sample-project-featured',
      type: 'project',
      title: 'Sample featured project',
      href: '/projects/sample-project-featured',
    });
  });

  it('orders shelves by status, tickets by number and build logs newest first', () => {
    const d = doc(validFiles());
    expect(d.pages.workbench.shelves.map((s: any) => s.status)).toEqual([
      'final-cut',
      'rough-cut',
      'drawer',
    ]);
    expect(d.pages['whats-next'].tickets.map((t: any) => t.number)).toEqual([1, 2, 3]);
    expect(d.pages.workbench.featured.buildLog.map((b: any) => b.date)).toEqual([
      '2024-05-20',
      '2024-04-12',
    ]);
  });

  it('gives a case study without a date no date, and keeps the role order', () => {
    const role = doc(validFiles()).pages.timeline.rows[0];
    expect(role.caseStudies.map((c: any) => c.id)).toEqual([
      'sample-case-study-one',
      'sample-case-study-two',
    ]);
    expect(role.caseStudies[1]).not.toHaveProperty('date');
  });
});

describe('drafts', () => {
  const withDraftTrip = () =>
    validFilesWith({
      add: [
        {
          path: 'fixtures/content/valid/trips/sample-trip-draft.md',
          text: readFileSync(join(REPO_ROOT, 'fixtures/content/valid/trips/sample-trip.md'), 'utf8')
            .replace('id: sample-trip', 'id: sample-trip-draft')
            .replace('state: published', 'state: draft'),
        },
      ],
    });

  it('are dropped from the public data, entirely', () => {
    const text = JSON.stringify(resolveFiles(withDraftTrip()).document);
    expect(text).not.toContain('sample-trip-draft');
  });

  it('are included, and listed, in a preview', () => {
    const d = doc(withDraftTrip(), PREVIEW);
    expect(d.build.mode).toBe('preview');
    expect(d.preview.drafts).toEqual(['sample-trip-draft']);
    expect(d.pages['beyond-work'].trips.map((t: any) => t.id)).toContain('sample-trip-draft');
    expect(published.previewSiteSchema.safeParse(d).success).toBe(true);
    expect(published.publishedSiteSchema.safeParse(d).success).toBe(false);
  });

  it('keep their temp markers out of public data, and flag them in a preview', () => {
    const files = validFilesWith({
      add: [
        {
          path: 'fixtures/content/valid/trips/sample-trip-draft.md',
          text: readFileSync(join(REPO_ROOT, 'fixtures/content/valid/trips/sample-trip.md'), 'utf8')
            .replace('id: sample-trip', 'id: sample-trip-draft')
            .replace('state: published', 'state: draft\ntemp:\n  - summary'),
        },
      ],
    });
    expect(JSON.stringify(resolveFiles(files).document)).not.toContain('temp');
    expect(doc(files, PREVIEW).preview.temp).toEqual([
      { target: 'sample-trip-draft', fields: ['summary'] },
    ]);
  });
});

describe('what the content must hold for the site to build', () => {
  it('reports a missing block', () => {
    const files = validFilesWith({ remove: ['hero.md'] });
    const result = resolveContent(checkFiles(files).set, PUBLIC);
    expect(result.document).toBeUndefined();
    expect(result.findings).toMatchObject([{ code: 'PIPELINE-MISSING-BLOCK', severity: 'error' }]);
    expect(result.findings[0]!.message).toContain('hero');
  });

  it('reports a block written twice', () => {
    const copy = validFiles().find((f) => f.path.endsWith('hero.md'))!;
    const files = validFilesWith({
      add: [{ ...copy, path: 'fixtures/content/valid/blocks/hero-again.md' }],
    });
    const result = resolveContent(checkFiles(files).set, PUBLIC);
    expect(result.findings).toMatchObject([{ code: 'PIPELINE-DUPLICATE-BLOCK' }]);
  });

  it('reports a missing section page', () => {
    const result = resolveContent(
      checkFiles(validFilesWith({ remove: ['section-page-timeline.md'] })).set,
      PUBLIC,
    );
    expect(result.findings.map((f) => f.code)).toEqual(['PIPELINE-MISSING-BLOCK']);
  });
});

describe('prose', () => {
  it('converts Markdown to the published rich text', () => {
    const { blocks, findings, links } = convertProse(
      'Plain **bold** and *emphasis* and `code`.\n\n### A sub-heading\n\n- one\n- two\n\n1. first\n\n> quoted\n\n```ts\nconst x = 1;\n```\n\n---\n\nSee [the Workbench](/workbench) and [mail](mailto:a@example.com) and [web](https://example.com/x).',
    );
    expect(findings).toEqual([]);
    expect(blocks.map((b) => b.type)).toEqual([
      'paragraph',
      'heading',
      'list',
      'list',
      'blockquote',
      'code',
      'thematicBreak',
      'paragraph',
    ]);
    expect(links).toEqual(['/workbench', 'mailto:a@example.com', 'https://example.com/x']);
    expect(published.richTextSchema.safeParse(blocks).success).toBe(true);
  });

  it('drops raw HTML and images and reports them; comments go silently', () => {
    const { blocks, findings } = convertProse(
      'Hello <b>there</b>.\n\n<div>block</div>\n\n![alt](https://example.com/a.png)\n\n<!-- a note -->',
    );
    expect(findings.map((f) => f.code)).toEqual(Array(4).fill('PIPELINE-DROPPED-MARKDOWN'));
    expect(findings.every((f) => f.severity === 'warning')).toBe(true);
    expect(JSON.stringify(blocks)).not.toContain('<b>');
    expect(published.richTextSchema.safeParse(blocks).success).toBe(true);
  });

  it('refuses link addresses the published shape does not allow, and keeps the link text', () => {
    const { blocks, findings } = convertProse(
      '[x](javascript:alert(1)) [y](http://example.com) [z](tel:+15550100) [w](relative.md)',
    );
    expect(findings.filter((f) => f.code === 'LINK-URL-SYNTAX')).toHaveLength(4);
    expect(JSON.stringify(blocks)).not.toContain('"link"');
  });

  it('reads reference-style links through their definitions', () => {
    const { blocks, links } = convertProse('[docs][1]\n\n[1]: https://example.com/docs');
    expect(links).toEqual(['https://example.com/docs']);
    expect(blocks).toHaveLength(1);
  });

  it('keeps a stray ":name" the directive syntax reads as the text the author wrote', () => {
    const { blocks } = convertProse('Meet :wave at noon');
    expect(JSON.stringify(blocks)).toContain(':wave');
  });

  it('the check stage reports HTML in prose as a warning that does not block', () => {
    const files = validFilesWith({
      replace: {
        'sample-case-study-one.md': (t) =>
          t.replace('A synthetic problem statement', 'A synthetic <b>problem</b> statement'),
      },
    });
    const outcome = checkFiles(files);
    expect(outcome.ok).toBe(true);
    expect(new Set(outcome.warnings.map((w) => w.code))).toEqual(
      new Set(['PIPELINE-DROPPED-MARKDOWN']),
    );
  });

  it('the check stage blocks a prose link with a disallowed address and a site link that leads nowhere', () => {
    const files = validFilesWith({
      replace: {
        'sample-case-study-one.md': (t) =>
          t.replace(
            'A synthetic problem statement for the sample case study.',
            'See [a](http://example.com), [b](/projects/sample-no-such), [c](#sample-no-such) and [d](/workbench).',
          ),
      },
    });
    const outcome = checkFiles(files);
    expect(outcome.errors.map((e) => e.code).sort()).toEqual([
      'LINK-URL-SYNTAX',
      'REF-UNRESOLVED',
      'REF-UNRESOLVED',
    ]);
  });

  it('accepts a site link to a page and an anchor that exist', () => {
    const files = validFilesWith({
      replace: {
        'sample-case-study-one.md': (t) =>
          t.replace(
            'A synthetic problem statement for the sample case study.',
            'See [a](/projects/sample-project-featured#sample-project-featured-log-2024-04-12), [b](#sample-case-study-two), [c](/timeline#sample-role-now).',
          ),
      },
    });
    expect(checkFiles(files).errors).toEqual([]);
    expect(resolveFiles(files).document).toBeDefined();
  });
});

describe('link addresses and phone numbers in published data', () => {
  it('blocks an http: or javascript: link in `links` as LINK-URL-SYNTAX', () => {
    const files = validFilesWith({
      replace: {
        'sample-role-now.md': (t) =>
          t.replace('https://example.com/sample-company', 'http://example.com/sample-company'),
      },
    });
    expect(checkFiles(files).errors.map((e) => e.code)).toEqual(['LINK-URL-SYNTAX']);
  });

  it('blocks a tel: link as SAFE-PHONE-LIKE, never as a link-syntax error', () => {
    const files = validFilesWith({
      replace: {
        'sample-role-now.md': (t) =>
          t.replace('https://example.com/sample-company', 'tel:+15550100'),
      },
    });
    expect(checkFiles(files).errors.map((e) => e.code)).toEqual(['SAFE-PHONE-LIKE']);
  });

  it('lets a reviewed exception through, but not a tel: link', () => {
    const files = validFilesWith({
      replace: {
        'moments.md': (t) =>
          t.replace('A synthetic one-liner for a life moment.', 'Won 1000-2000 points.'),
        'site-settings.md': (t) =>
          t.replace(
            'reviewedNumberExceptions: []',
            'reviewedNumberExceptions:\n  - text: 1000-2000\n    note: a score',
          ),
      },
    });
    expect(checkFiles(files).errors).toEqual([]);
  });

  it('never repeats the number in its message', () => {
    const files = validFilesWith({
      replace: {
        'moments.md': (t) =>
          t.replace('A synthetic one-liner for a life moment.', 'Call 5550100123 please'),
      },
    });
    const [error] = checkFiles(files).errors;
    expect(error!.code).toBe('SAFE-PHONE-LIKE');
    expect(error!.message).not.toContain('5550100123');
  });

  it('scans photo addresses too, and says the number came from a photo address', () => {
    const files = validFilesWith({
      replace: { 'hero.md': (t) => t.replace('hero.jpg', 'hero-1234567890123.jpg') },
    });
    const errors = checkFiles(files).errors;
    expect(errors.map((e) => e.code)).toEqual(['SAFE-PHONE-LIKE']);
    expect(errors[0]!.message).toContain('in a photo address');
    expect(errors[0]!.path).toEqual(['photo', 'url']);
    expect(JSON.stringify(errors)).not.toContain('1234567890123');
    // The owner can record the exact number (a media ID) as a reviewed exception.
    const reviewed = validFilesWith({
      replace: {
        'hero.md': (t) => t.replace('hero.jpg', 'hero-1234567890123.jpg'),
        'site-settings.md': (t) =>
          t.replace(
            'reviewedNumberExceptions: []',
            'reviewedNumberExceptions:\n  - text: "1234567890123"\n    note: a media ID',
          ),
      },
    });
    expect(checkFiles(reviewed).errors).toEqual([]);
  });

  it('scans photo addresses in entries and in the collections too', () => {
    const files = validFilesWith({
      replace: {
        'sample-trip.md': (t) => t.replace('trip-1.jpg', '9876543210.jpg'),
      },
    });
    const codes = checkFiles(files).errors.map((e) => e.code);
    expect(codes.length).toBeGreaterThan(0);
    expect(new Set(codes)).toEqual(new Set(['SAFE-PHONE-LIKE']));
  });

  it('finds a number hidden in prose: markup, entities, escapes and invisible characters', () => {
    const hidden: Record<string, string> = {
      'soft line break': 'Call 98765\n43210 now.',
      'bold split': 'Call **98765** 43210 now.',
      'emphasis and code split': 'Call *98765*`43210` now.',
      'link text split': 'Call [98765](/workbench)43210 now.',
      entity: 'Call 98765&nbsp;43210 now.',
      'numeric entity': 'Call &#57;876543210 now.',
      'backslash escapes': String.raw`Call 987\-654\-3210 now.`,
      'invisible characters': 'Call 98765​43210 now.',
      'other-script digits': 'Call ९८७६५४३२१० now.',
      'glued to a word': 'Call Phone-9876543210 now.',
    };
    for (const [name, text] of Object.entries(hidden)) {
      const files = validFilesWith({
        replace: {
          'sample-case-study-one.md': (t) =>
            t.replace('A synthetic problem statement for the sample case study.', text),
        },
      });
      const codes = checkFiles(files).errors.map((e) => e.code);
      expect(codes, name).toEqual(['SAFE-PHONE-LIKE']);
    }
  });

  it('a list of years in prose or in a list block is not a phone number', () => {
    const prose = [
      'I worked on it in 2021, 2022 and 2023.',
      'Active years: 2019, 2020, 2021.',
      '- 2019, 2020, 2021\n- 2022, 2023, 2024\n- Scores 100, 200, 300, 400',
      '1. in 2021, 2022 and 2023\n2. then 2019, 2020, 2021',
    ];
    for (const text of prose) {
      const files = validFilesWith({
        replace: {
          'sample-case-study-one.md': (t) =>
            t.replace('A synthetic problem statement for the sample case study.', text),
        },
      });
      expect(checkFiles(files).errors, text).toEqual([]);
    }
    // the same years with no space after the commas are one run of digits
    const files = validFilesWith({
      replace: {
        'sample-case-study-one.md': (t) =>
          t.replace('A synthetic problem statement for the sample case study.', '- 2019,2020,2021'),
      },
    });
    expect(checkFiles(files).errors.map((e) => e.code)).toEqual(['SAFE-PHONE-LIKE']);
  });

  it('a reviewed exception for a short piece does not hide the number around it', () => {
    const files = validFilesWith({
      replace: {
        'moments.md': (t) =>
          t.replace('A synthetic one-liner for a life moment.', 'Call 98765 43210 please'),
        'site-settings.md': (t) =>
          t.replace(
            'reviewedNumberExceptions: []',
            'reviewedNumberExceptions:\n  - text: "3210"\n    note: a score',
          ),
      },
    });
    expect(checkFiles(files).errors.map((e) => e.code)).toEqual(['SAFE-PHONE-LIKE']);
  });
});

describe('other rules on cross-file content', () => {
  it('a case study listed by one role but belonging to another is REF-UNRESOLVED', () => {
    const files = validFilesWith({
      add: [
        {
          path: 'fixtures/content/valid/roles/sample-role-old.md',
          text: readFileSync(
            join(REPO_ROOT, 'fixtures/content/valid/roles/sample-role-now.md'),
            'utf8',
          )
            .replace('id: sample-role-now', 'id: sample-role-old')
            .replace('end: now', 'end: "2024-05"')
            .replace('start: "2024-06"', 'start: "2023-01"'),
        },
      ],
    });
    expect(checkFiles(files).errors.map((e) => e.code)).toEqual([
      'REF-UNRESOLVED',
      'REF-UNRESOLVED',
    ]);
  });

  it('a case study its role does not list still shows, after the listed ones', () => {
    const files = validFilesWith({
      replace: { 'sample-role-now.md': (t) => t.replace('  - sample-case-study-two\n', '') },
    });
    const role = doc(files).pages.timeline.rows[0];
    expect(role.caseStudies.map((c: any) => c.id)).toEqual([
      'sample-case-study-one',
      'sample-case-study-two',
    ]);
  });
});
