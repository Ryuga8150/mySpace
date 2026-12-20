import type { MetadataRoute } from 'next';
import { canonicalAddress } from './_navigation/canonical-address.ts';
import { getCanonicalPages, getFrame } from './_data/index.ts';

// Static export: written once at build time to out/sitemap.xml.
export const dynamic = 'force-static';

/**
 * The sitemap: the canonical pages only (sections, projects, trips), at the site's origin, each in the one
 * canonical form the pages' own `<link rel="canonical">` uses (Home is the bare origin, no trailing slash).
 * Anchored entries (fragments) and the 404 are not listed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const { origin } = getFrame().build;
  return getCanonicalPages().map((page) => ({ url: canonicalAddress(origin, page.path) }));
}
