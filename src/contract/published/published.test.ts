import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  REPO_ROOT,
  VALID_FIXTURES,
  markdownFiles,
  validateFile,
} from '../test-support/fixtures.ts';
import { listPages } from './addresses.ts';
import {
  previewSiteSchema,
  publishedSiteSchema,
  siteDocumentSchema,
  type PreviewSite,
  type PublishedSite,
} from './document.ts';

/** A JSON document edited freely by the tests below. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any;

const SAMPLE_PATH = join(REPO_ROOT, 'fixtures/published/sample-site.json');
const sampleJson = (): Loose => JSON.parse(readFileSync(SAMPLE_PATH, 'utf8'));

/** Every object in a JSON value. */
function objects(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.flatMap(objects);
  if (typeof value !== 'object' || value === null) return [];
  const object = value as Record<string, unknown>;
  return [object, ...Object.values(object).flatMap(objects)];
}

function issuesOf(schema: typeof publishedSiteSchema | typeof previewSiteSchema, data: unknown) {
  const result = schema.safeParse(data);
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
}

describe('fixtures/published/sample-site.json', () => {
  it('is a valid PUBLIC document', () => {
    expect(issuesOf(publishedSiteSchema, sampleJson())).toEqual([]);
  });

  it('is also accepted by the combined schema, and not as a PREVIEW document', () => {
    expect(siteDocumentSchema.safeParse(sampleJson()).success).toBe(true);
    expect(previewSiteSchema.safeParse(sampleJson()).success).toBe(false);
  });

  it('is marked as sample data, with no real personal data', () => {
    const doc = publishedSiteSchema.parse(sampleJson());
    expect(doc.build).toEqual({
      mode: 'public',
      origin: 'https://example.com',
      sampleData: true,
      phase: 'pre-content',
    });
    const text = JSON.stringify(doc);
    expect(text).not.toMatch(/@/); // no email address
    expect(text).not.toMatch(/(\+?\d[\s().-]?){10,}/); // no phone-like number
    for (const link of text.match(/https?:\/\/[^"]+/g) ?? []) {
      expect(new URL(link).hostname, link).toBe('example.com');
    }
  });

  it('is JSON-only: parsing and writing it again changes nothing', () => {
    const parsed = publishedSiteSchema.parse(sampleJson());
    expect(JSON.parse(JSON.stringify(parsed))).toEqual(parsed);
    expect(parsed).toEqual(sampleJson());
  });

  it('holds no state, temp or draft field anywhere, and no internal values', () => {
    const forbidden = ['state', 'temp', 'draft', 'drafts', 'preview', 'reviewedNumberExceptions'];
    for (const object of objects(sampleJson())) {
      for (const key of forbidden) expect(object, key).not.toHaveProperty(key);
    }
  });

  it('has the five sections, the 404 copy and a page for every project and trip', () => {
    const doc = publishedSiteSchema.parse(sampleJson());
    expect(Object.keys(doc.sections)).toEqual([
      'home',
      'workbench',
      'timeline',
      'beyond-work',
      'whats-next',
    ]);
    expect(doc.notFound.headline).toBeTruthy();
    expect(listPages(doc).map((page) => page.path)).toEqual([
      '/',
      '/workbench',
      '/timeline',
      '/beyond-work',
      '/whats-next',
      '/projects/sample-project-featured',
      '/projects/sample-project-learning',
      '/projects/sample-project-footage',
      '/projects/sample-project-drawer',
      '/projects/sample-project-drawer-quiet',
      '/trips/sample-trip',
      '/trips/sample-trip-coast',
    ]);
  });
});

describe('the sample agrees with fixtures/content/valid', () => {
  const records = markdownFiles(VALID_FIXTURES).flatMap((file) => [...validateFile(file).records]);
  const entries = records.filter((record) => 'type' in record);
  const nested = entries.flatMap((entry) => (entry.type === 'project' ? entry.buildLog : []));
  const titleById = new Map<string, string | undefined>(
    [...entries, ...nested].map((entry) => [entry.id, entry.title]),
  );
  const blocks = records.filter((record) => 'block' in record);
  const skills = new Set(blocks.flatMap((b) => (b.block === 'skills-list' ? b.skills : [])));
  const tags = new Set(blocks.flatMap((b) => (b.block === 'tags-list' ? b.tags : [])));

  it('uses only IDs and titles of the valid content', () => {
    const seen = new Set<string>();
    for (const object of objects(sampleJson())) {
      if (typeof object.id !== 'string' || typeof object.type !== 'string') continue;
      seen.add(object.id);
      expect(titleById.has(object.id), object.id).toBe(true);
      if (typeof object.title === 'string' && titleById.get(object.id) !== undefined) {
        expect(object.title, object.id).toBe(titleById.get(object.id));
      }
    }
    // every published entry of the valid content appears somewhere in the sample
    const published = [...entries, ...nested].filter((entry) => entry.state === 'published');
    for (const entry of published) expect(seen.has(entry.id), entry.id).toBe(true);
  });

  it('uses only skills and tags from the shared lists', () => {
    for (const object of objects(sampleJson())) {
      for (const skill of (object.skills as string[] | undefined) ?? []) {
        expect(skills.has(skill), skill).toBe(true);
      }
      for (const tag of (object.tags as string[] | undefined) ?? []) {
        expect(tags.has(tag), tag).toBe(true);
      }
    }
  });
});

describe('PUBLIC schema: drafts and temp values cannot be represented', () => {
  it('rejects a state, temp or draft field on any entry', () => {
    const where: [string, (doc: Loose) => Loose][] = [
      ['a role row', (d) => d.pages.timeline.rows[0]],
      ['a case study', (d) => d.pages.timeline.rows[0].caseStudies[0]],
      ['a moment', (d) => d.pages.timeline.rows[1]],
      ['a project card', (d) => d.pages.workbench.shelves[0].projects[0]],
      ['a build-log entry', (d) => d.projects[0].buildLog[0]],
      ['a trip card', (d) => d.trips[0].trip],
      ['a ticket', (d) => d.pages['whats-next'].tickets[0]],
      ['the site values', (d) => d.site],
      ['the home page', (d) => d.pages.home],
    ];
    for (const key of ['state', 'temp', 'draft']) {
      for (const [name, pick] of where) {
        const doc = sampleJson();
        pick(doc)[key] = key === 'temp' ? [] : 'published';
        expect(issuesOf(publishedSiteSchema, doc), `${key} on ${name}`).not.toEqual([]);
      }
    }
  });

  it('rejects a preview object and preview mode', () => {
    const withFlags = { ...sampleJson(), preview: { drafts: [], temp: [] } };
    expect(issuesOf(publishedSiteSchema, withFlags)).not.toEqual([]);
    const preview = {
      ...sampleJson(),
      build: { mode: 'preview', sampleData: true, phase: 'pre-content' },
    };
    expect(issuesOf(publishedSiteSchema, preview)).not.toEqual([]);
  });

  it('does not carry the reviewed number exceptions', () => {
    const doc = sampleJson();
    doc.site.reviewedNumberExceptions = [{ text: '12345' }];
    expect(issuesOf(publishedSiteSchema, doc)).not.toEqual([]);
  });

  it('rejects a photo that is not a direct https address, or has no alt text', () => {
    const cases: [string, (d: Loose) => void][] = [
      ['http', (d) => (d.site.previewImage.url = 'http://example.com/a.jpg')],
      [
        'sharing page',
        (d) => (d.pages.home.hero.photo.url = 'https://drive.google.com/file/d/abc/view'),
      ],
      ['not an address', (d) => (d.trips[0].photos[0].url = 'trip-1.jpg')],
      [
        'diagram url',
        (d) => (d.pages.timeline.rows[0].caseStudies[0].diagram.url = 'ftp://example.com/d.png'),
      ],
      ['no alt text', (d) => delete d.pages.home.hero.photo.alt],
      ['blank alt text', (d) => (d.trips[0].photos[0].alt = '  ')],
    ];
    for (const [name, change] of cases) {
      const doc = sampleJson();
      change(doc);
      expect(issuesOf(publishedSiteSchema, doc), name).not.toEqual([]);
    }
    const decorative = sampleJson();
    delete decorative.pages.home.hero.photo.alt;
    decorative.pages.home.hero.photo.decorative = true;
    expect(issuesOf(publishedSiteSchema, decorative)).toEqual([]);
  });

  it('is strict: an unknown field is an error, not ignored', () => {
    const doc = sampleJson();
    doc.pages.home.extra = 1;
    expect(issuesOf(publishedSiteSchema, doc)).not.toEqual([]);
  });
});

describe('PREVIEW schema', () => {
  const previewJson = (): Loose => {
    const doc = sampleJson();
    doc.build.mode = 'preview';
    doc.preview = {
      drafts: ['sample-moment-two'],
      temp: [
        { target: 'sample-moment-two', fields: ['summary'] },
        { target: 'hero', fields: ['photo.alt'] },
      ],
    };
    // a draft or temp value may carry a placeholder a published one could not
    doc.pages.home.hero.photo = { url: 'https://example.com/placeholder', decorative: false };
    return doc;
  };

  it('accepts the same document in preview mode with the drafts and temp values it shows', () => {
    expect(issuesOf(previewSiteSchema, previewJson())).toEqual([]);
    expect(issuesOf(publishedSiteSchema, previewJson())).not.toEqual([]);
  });

  it('needs the preview flags and the preview mode', () => {
    const noFlags = previewJson();
    delete noFlags.preview;
    expect(issuesOf(previewSiteSchema, noFlags)).not.toEqual([]);
    const publicMode = previewJson();
    publicMode.build.mode = 'public';
    expect(issuesOf(previewSiteSchema, publicMode)).not.toEqual([]);
  });

  it('is the same document: preview page slices fit the PUBLIC types', () => {
    const preview: PreviewSite = previewSiteSchema.parse(previewJson());
    const pages: PublishedSite['pages'] = preview.pages;
    const projects: PublishedSite['projects'] = preview.projects;
    const trips: PublishedSite['trips'] = preview.trips;
    expect([Object.keys(pages).length, projects.length, trips.length]).toEqual([5, 5, 2]);
  });
});

describe('the document hangs together', () => {
  it('rejects an address that leads to no page', () => {
    const doc = sampleJson();
    doc.pages.home.exhibits.project.entry.href = '/projects/sample-project-other';
    doc.pages.home.exhibits.project.entry.id = 'sample-project-other';
    expect(issuesOf(publishedSiteSchema, doc).join('\n')).toMatch(/not a page in this document/);
  });

  it('rejects an address whose fragment is not an anchor on its page', () => {
    const doc = sampleJson();
    doc.pages.home.teaser[0].href = '/timeline#sample-role-nope';
    doc.pages.home.teaser[0].id = 'sample-role-nope';
    expect(issuesOf(publishedSiteSchema, doc).join('\n')).toMatch(/not an anchor on \/timeline/);
  });

  it('rejects an address that does not match its entry', () => {
    const doc = sampleJson();
    doc.pages.timeline.rows[0].href = '/timeline#sample-moment-one';
    expect(issuesOf(publishedSiteSchema, doc)).not.toEqual([]);
  });

  it('rejects an anchor that is not the ID', () => {
    const doc = sampleJson();
    doc.pages.timeline.rows[1].anchor = 'something-else';
    expect(issuesOf(publishedSiteSchema, doc)).not.toEqual([]);
  });

  it('rejects a section slice at the wrong address, or one that differs from "sections"', () => {
    const wrongPath = sampleJson();
    wrongPath.pages.workbench.meta.path = '/projects';
    expect(issuesOf(publishedSiteSchema, wrongPath)).not.toEqual([]);
    const differs = sampleJson();
    differs.sections.timeline.title = 'Another title';
    expect(issuesOf(publishedSiteSchema, differs).join('\n')).toMatch(
      /must equal that page's metadata/,
    );
  });

  it('rejects a project or trip page at the wrong address, or two pages at one address', () => {
    const wrongPath = sampleJson();
    wrongPath.projects[0].meta.path = '/projects/other';
    expect(issuesOf(publishedSiteSchema, wrongPath)).not.toEqual([]);
    const twice = sampleJson();
    twice.projects.push(structuredClone(twice.projects[0]));
    expect(issuesOf(publishedSiteSchema, twice).join('\n')).toMatch(/share the address/);
  });

  it('rejects a closed ticket without its closing entry, and a featured project not flagged featured', () => {
    const ticket = sampleJson();
    delete ticket.pages['whats-next'].tickets[0].closedBy;
    expect(issuesOf(publishedSiteSchema, ticket)).not.toEqual([]);
    const featured = sampleJson();
    featured.pages.workbench.featured.project.featured = false;
    expect(issuesOf(publishedSiteSchema, featured)).not.toEqual([]);
  });

  it('rejects a project built while learning with no "added" note, progress on a non-rough cut, and a duplicate shelf', () => {
    const note = sampleJson();
    delete note.pages.workbench.shelves[1].projects[0].addedNote;
    expect(issuesOf(publishedSiteSchema, note)).not.toEqual([]);
    const progress = sampleJson();
    progress.pages.workbench.shelves[0].projects[0].progress = 10;
    expect(issuesOf(publishedSiteSchema, progress)).not.toEqual([]);
    const shelf = sampleJson();
    shelf.pages.workbench.shelves.push(structuredClone(shelf.pages.workbench.shelves[0]));
    expect(issuesOf(publishedSiteSchema, shelf)).not.toEqual([]);
  });

  it('rejects a teaser of more than three', () => {
    const doc = sampleJson();
    doc.pages.home.teaser.push(structuredClone(doc.pages.home.teaser[0]));
    expect(issuesOf(publishedSiteSchema, doc)).not.toEqual([]);
  });
});
