import type { SiteDocument } from './document.ts';

/**
 * Addresses (overview.md §6, content-model.md §4.1). Pure text helpers, shared by the pipeline (which
 * builds every `href`) and the app (which lists the pages to pre-render). No file access, no browser.
 */

/** The five tabs, in tab order. The 404 is not a tab and has no canonical address. */
export const SECTION_IDS = ['home', 'workbench', 'timeline', 'beyond-work', 'whats-next'] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** The canonical address of each section (overview.md §6). */
export const SECTION_PATHS: Record<SectionId, string> = {
  home: '/',
  workbench: '/workbench',
  timeline: '/timeline',
  'beyond-work': '/beyond-work',
  'whats-next': '/whats-next',
};

/** The 8 entry types, by the name used in the `type` field. A test keeps this list equal to the contract's. */
export const ENTRY_TYPE_NAMES = [
  'role',
  'case-study',
  'education',
  'project',
  'build-log-entry',
  'trip',
  'ticket',
  'moment',
] as const;
export type EntryTypeName = (typeof ENTRY_TYPE_NAMES)[number];

export const projectPath = (id: string): string => `/projects/${id}`;
export const tripPath = (id: string): string => `/trips/${id}`;

/**
 * The address of an entry. Projects and trips have their own page; every other type is an anchor (the
 * fragment is the entry's ID, which never changes) on its containing page. A build-log entry lives on its
 * project's page, so its project's ID is needed.
 */
export function entryHref(type: EntryTypeName, id: string, projectId?: string): string {
  switch (type) {
    case 'project':
      return projectPath(id);
    case 'trip':
      return tripPath(id);
    case 'ticket':
      return `${SECTION_PATHS['whats-next']}#${id}`;
    case 'build-log-entry':
      if (projectId === undefined)
        throw new Error('A build-log entry address needs its project ID.');
      return `${projectPath(projectId)}#${id}`;
    default:
      return `${SECTION_PATHS.timeline}#${id}`; // role, case study, education, moment
  }
}

/** True when `href` is a valid address for an entry of this type and ID (a build-log entry's project is not checked). */
export function hrefMatchesType(type: EntryTypeName, id: string, href: string): boolean {
  if (type === 'build-log-entry') {
    return href.startsWith('/projects/') && href.endsWith(`#${id}`) && href.split('#').length === 2;
  }
  return href === entryHref(type, id);
}

/**
 * True for an absolute https origin and nothing more: `https://example.com` or `https://example.com:8443`,
 * with no path (not even a trailing slash), query, fragment or credentials, and already in the browser's
 * normal form (lowercase host).
 */
export function isHttpsOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname !== '' && url.origin === value;
  } catch {
    return false;
  }
}

/** The absolute address of a canonical path (`/projects/plura`, optionally with a fragment) at the site's origin. */
export function absoluteUrl(origin: string, path: string): string {
  if (!isHttpsOrigin(origin)) throw new Error(`Not an https origin: ${origin}`);
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error(`Not a site path: ${path}`);
  return `${origin}${path}`;
}

/** Split an address into the page and the optional fragment. */
export function splitHref(href: string): { path: string; fragment: string | undefined } {
  const hash = href.indexOf('#');
  return hash === -1
    ? { path: href, fragment: undefined }
    : { path: href.slice(0, hash), fragment: href.slice(hash + 1) };
}

/** The kinds of page the site has (the 404 is separate: it has no address). */
export type PageKind = 'section' | 'project' | 'trip';

/** One canonical page of a document: its address and its own slice of data. */
export interface PageListing {
  readonly path: string;
  readonly kind: PageKind;
  /** The section, project ID or trip ID. */
  readonly id: string;
  readonly meta: { readonly path: string; readonly title: string; readonly description: string };
}

/**
 * Every canonical page of a document, in sitemap order (sections, then projects, then trips). The pipeline
 * pre-renders and lists these; the app derives its static paths from them. Anchored entries are not pages.
 */
export function listPages(site: SiteDocument): PageListing[] {
  return [
    ...SECTION_IDS.map((id): PageListing => ({
      path: SECTION_PATHS[id],
      kind: 'section',
      id,
      meta: site.pages[id].meta,
    })),
    ...site.projects.map((page): PageListing => ({
      path: page.meta.path,
      kind: 'project',
      id: page.project.id,
      meta: page.meta,
    })),
    ...site.trips.map((page): PageListing => ({
      path: page.meta.path,
      kind: 'trip',
      id: page.trip.id,
      meta: page.meta,
    })),
  ];
}
