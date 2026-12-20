import type { Metadata } from 'next';
import type { PageMeta, SiteDocument } from '@/contract/published/index.ts';
import { canonicalAddress } from './canonical-address.ts';

/**
 * Page metadata (Navigation module, modules.md §5): title, description and canonical address from each page's
 * meta, and the site's preview card (D-043) from the site values. Every address is built from `build.origin`.
 */

type Frame = Pick<SiteDocument, 'build' | 'site'>;

/** The full browser title of a page: its own title, then the site title. */
export function fullTitle(frame: Frame, pageTitle: string): string {
  return `${pageTitle} · ${frame.site.siteTitle}`;
}

function previewCard(frame: Frame) {
  const { url, alt } = frame.site.previewImage;
  return [{ url, ...(alt === undefined || alt === '' ? {} : { alt }) }];
}

/** Site-wide metadata for the root layout. A preview build is never for search engines. */
export function rootMetadata(frame: Frame): Metadata {
  const { site, build } = frame;
  return {
    metadataBase: new URL(build.origin),
    title: site.siteTitle,
    description: site.siteDescription,
    openGraph: {
      type: 'website',
      siteName: site.siteTitle,
      title: site.siteTitle,
      description: site.siteDescription,
      images: previewCard(frame),
    },
    twitter: {
      card: 'summary_large_image',
      title: site.siteTitle,
      description: site.siteDescription,
      images: previewCard(frame),
    },
    ...(build.mode === 'preview' ? { robots: { index: false, follow: false } } : {}),
  };
}

/** One page's metadata: title, description, canonical address and its share card. */
export function pageMetadata(frame: Frame, meta: PageMeta): Metadata {
  const canonical = canonicalAddress(frame.build.origin, meta.path);
  const title = fullTitle(frame, meta.title);
  return {
    // Absolute: a title template doesn't apply to a page in the layout's own segment (Home).
    title: { absolute: title },
    description: meta.description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      siteName: frame.site.siteTitle,
      url: canonical,
      title,
      description: meta.description,
      images: previewCard(frame),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: meta.description,
      images: previewCard(frame),
    },
  };
}
