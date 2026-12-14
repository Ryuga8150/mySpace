import {
  listPages,
  type PublishedSite,
  type SectionId,
  type SiteDocument,
} from '@/contract/published/index.ts';
import { loadSiteDocument } from './load.ts';

/**
 * Data access: the only loader of published data (modules.md §5). It hands each page only its own slice
 * (D-142). It transforms nothing (the pipeline did) and fetches no image (D-152).
 */

let cache: SiteDocument | undefined;

/** The whole document, loaded once per build process. Pages use the accessors below, not this. */
function site(): SiteDocument {
  cache ??= loadSiteDocument();
  return cache;
}

/** Forget the loaded document (tests only). */
export function resetDataCache(): void {
  cache = undefined;
}

/** What the frame needs on every page: the build flags, the site values and the five tabs' metadata. */
export function getFrame(): Pick<SiteDocument, 'build' | 'site' | 'sections'> {
  const { build, site: info, sections } = site();
  return { build, site: info, sections };
}

/** One section's own slice. */
export function getSectionPage<K extends SectionId>(id: K): PublishedSite['pages'][K] {
  return site().pages[id];
}

/** The 404 view's copy. */
export function getNotFoundPage(): SiteDocument['notFound'] {
  return site().notFound;
}

/** A project's page, or `undefined` for an unknown ID. */
export function getProjectPage(id: string): SiteDocument['projects'][number] | undefined {
  return site().projects.find((page) => page.project.id === id);
}

/** A trip's page, or `undefined` for an unknown ID. */
export function getTripPage(id: string): SiteDocument['trips'][number] | undefined {
  return site().trips.find((page) => page.trip.id === id);
}

/** Every canonical page (path, kind, ID, metadata), in sitemap order. */
export function getCanonicalPages(): ReturnType<typeof listPages> {
  return listPages(site());
}

/** The IDs `generateStaticParams` pre-renders. */
export function getProjectIds(): string[] {
  return getCanonicalPages()
    .filter((page) => page.kind === 'project')
    .map((page) => page.id);
}

export function getTripIds(): string[] {
  return getCanonicalPages()
    .filter((page) => page.kind === 'trip')
    .map((page) => page.id);
}
