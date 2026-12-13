import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/contract/published/index.ts';
import { getCanonicalPages, getFrame } from './_data/index.ts';

// Static export: written once at build time to out/sitemap.xml.
export const dynamic = 'force-static';

/**
 * The sitemap: the canonical pages only (sections, projects, trips), at the site's origin. Anchored entries
 * (fragments) and the 404 are not listed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const { origin } = getFrame().build;
  return getCanonicalPages().map((page) => ({ url: absoluteUrl(origin, page.path) }));
}
