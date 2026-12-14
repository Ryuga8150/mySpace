import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PUBLIC_DATA_FILE,
  listPages,
  siteDocumentSchema,
  type SiteDocument,
} from '../../../src/contract/published/index.ts';

/**
 * What the browser tests expect to find, read from the data the pipeline just published
 * (`.generated/public/site.json`, validated by the contract). The tests assert the built site against it, so
 * they follow whatever content the build used (the fixtures, in the suite).
 */

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

function load(): SiteDocument {
  const file = path.join(repoRoot, PUBLIC_DATA_FILE);
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    throw new Error(
      `${PUBLIC_DATA_FILE} is missing. The browser tests run on the built site: run "npm run publish" first.`,
    );
  }
  return siteDocumentSchema.parse(JSON.parse(text));
}

export const site: SiteDocument = load();

/** Every canonical page (the five sections, the projects and the trips), with its path and metadata. */
export const pages = listPages(site);

/** The timeline rows that live at a fragment of /timeline (a project row has its own page, so no anchor). */
export const anchoredTimelineRows = site.pages.timeline.rows.filter(
  (row): row is typeof row & { anchor: string } =>
    'anchor' in row && typeof row.anchor === 'string',
);

export const sectionPages = pages.filter((page) => page.kind === 'section');

/** The browser title a page gets (metadata.ts: the page's title, then the site title). */
export const fullTitle = (pageTitle: string): string => `${pageTitle} · ${site.site.siteTitle}`;

/** The headline of a page: its `<h1>`. Sections have one in their slice; project and trip pages use their title. */
export function headingOf(page: (typeof pages)[number]): string {
  if (page.kind === 'section') {
    const slice = site.pages[page.id as keyof SiteDocument['pages']];
    return slice.headline;
  }
  return page.meta.title;
}

/** A path that exists in no build: the 404 view is shown for it. */
export const UNKNOWN_PATHS = [
  '/this-page-does-not-exist',
  '/projects/not-a-listed-project',
  '/trips/not-a-listed-trip',
  '/workbench/not-a-page',
  '/timeline/extra/segments',
  '/index.php',
  '/projects',
  '/trips',
];
