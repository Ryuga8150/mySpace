import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DATA_FILE_ENV, loadSiteDocument } from '@/app/_data/load.ts';
import { resetDataCache } from '@/app/_data/index.ts';
import { Banners } from '@/app/_frame/banners/index.ts';
import { pageMetadata, rootMetadata } from '@/app/_navigation/metadata.ts';
import sitemap from '@/app/sitemap.ts';
import { generateMetadata as notFoundMetadata } from '@/app/not-found.tsx';

const SAMPLE = 'fixtures/published/sample-site.json';
const doc = loadSiteDocument({ [DATA_FILE_ENV]: SAMPLE });

describe('banners (T6 criterion 6, D-151)', () => {
  const html = (build: typeof doc.build) => renderToStaticMarkup(<Banners build={build} />);

  it('shows SAMPLE DATA with its marker when build.sampleData is true', () => {
    const markup = html({ ...doc.build, sampleData: true });
    expect(markup).toContain('data-banner="sample-data"');
    expect(markup).toContain('SAMPLE DATA');
    expect(markup).not.toContain('data-banner="preview"');
  });

  it('shows PREVIEW with its marker when build.mode is preview', () => {
    const markup = html({ ...doc.build, mode: 'preview' as never, sampleData: false });
    expect(markup).toContain('data-banner="preview"');
    expect(markup).toContain('PREVIEW');
    expect(markup).not.toContain('data-banner="sample-data"');
  });

  it('shows both for a sample-data preview, and neither for a real public build', () => {
    const both = html({ ...doc.build, mode: 'preview' as never, sampleData: true });
    expect(both).toContain('data-banner="sample-data"');
    expect(both).toContain('data-banner="preview"');
    expect(html({ ...doc.build, sampleData: false })).toBe('');
  });
});

describe('metadata (T6 criterion 3)', () => {
  it('builds each page title, description and canonical address from its meta and the origin', () => {
    const meta = doc.pages.workbench.meta;
    const metadata = pageMetadata(doc, meta);
    expect(metadata.title).toEqual({ absolute: `${meta.title} · ${doc.site.siteTitle}` });
    expect(metadata.description).toBe(meta.description);
    expect(metadata.alternates?.canonical).toBe(`${doc.build.origin}${meta.path}`);
    expect(metadata.openGraph?.url).toBe(`${doc.build.origin}${meta.path}`);
  });

  it('carries the preview card from the site values (D-043)', () => {
    const root = rootMetadata(doc);
    expect(root.metadataBase?.toString()).toBe(`${doc.build.origin}/`);
    expect(root.openGraph?.images).toEqual([
      { url: doc.site.previewImage.url, alt: doc.site.previewImage.alt },
    ]);
    expect((root.twitter as { card?: string }).card).toBe('summary_large_image');
    expect(root.robots).toBeUndefined();
  });

  it('keeps a preview build out of search engines', () => {
    const preview = { ...doc, build: { ...doc.build, mode: 'preview' as never } };
    expect(rootMetadata(preview).robots).toEqual({ index: false, follow: false });
  });
});

describe('sitemap and 404 (T6 criteria 2, 3)', () => {
  beforeEach(() => {
    vi.stubEnv(DATA_FILE_ENV, SAMPLE);
    resetDataCache();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    resetDataCache();
  });

  it('lists the canonical pages only: absolute, no fragments, no 404', () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(5 + doc.projects.length + doc.trips.length);
    // One canonical form, the page's own: Home is the bare origin, the rest have no trailing slash.
    expect(urls[0]).toBe(doc.build.origin);
    for (const url of urls) {
      expect(url.startsWith(doc.build.origin)).toBe(true);
      expect(url.endsWith('/')).toBe(false);
      expect(url).not.toContain('#');
      expect(url).not.toMatch(/404|not-found/);
    }
    for (const project of doc.projects)
      expect(urls).toContain(`${doc.build.origin}${project.meta.path}`);
    for (const trip of doc.trips) expect(urls).toContain(`${doc.build.origin}${trip.meta.path}`);
  });

  it('leaves the 404 not-for-indexing to Next, with no robots tag of its own', () => {
    const metadata = notFoundMetadata();
    // Next writes the one robots tag itself (`noindex`) on every not-found page. Setting a value here would add a
    // second tag, and `null` removes the one a preview build's root layout would otherwise add.
    expect(metadata.robots).toBeNull();
    expect(metadata.description).toBe(doc.notFound.searchDescription);
  });
});
