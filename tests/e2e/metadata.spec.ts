import type { Page } from '@playwright/test';
import { absoluteUrl } from '../../src/contract/published/addresses.ts';
import { expect, hydrated, tabs, test } from './support/test.ts';
import { anchoredTimelineRows, fullTitle, pages, sectionPages, site } from './support/site.ts';

/**
 * NFR-SEO-01 ("verified in a real browser with the app running", D-061) and FR-GLB-11: every canonical page sets
 * its own title, description and canonical address, on a direct visit and after in-app navigation; anchored
 * entries keep the containing page's canonical address; the 404 view is not for indexing.
 */

/** What the browser's document says about the page it shows now. */
const metaOf = (page: Page) =>
  page.evaluate(() => ({
    title: document.title,
    description: [...document.querySelectorAll('meta[name="description"]')].map((tag) =>
      tag.getAttribute('content'),
    ),
    canonical: [...document.querySelectorAll('link[rel="canonical"]')].map((tag) =>
      tag.getAttribute('href'),
    ),
    robots: [...document.querySelectorAll('meta[name="robots"]')].map((tag) =>
      tag.getAttribute('content'),
    ),
    ogUrl: [...document.querySelectorAll('meta[property="og:url"]')].map((tag) =>
      tag.getAttribute('content'),
    ),
    ogTitle: [...document.querySelectorAll('meta[property="og:title"]')].map((tag) =>
      tag.getAttribute('content'),
    ),
    h1: document.querySelectorAll('h1').length,
    lang: document.documentElement.lang,
  }));

/**
 * The canonical address of a path, in the form a browser normalises it to (`https://example.com` and
 * `https://example.com/` are the same address; the page writes the first form, the sitemap the second).
 */
const canonicalOf = (path: string) => new URL(absoluteUrl(site.build.origin, path)).href;
const normalised = (values: (string | null)[]) => values.map((value) => new URL(value ?? '').href);

for (const entry of pages) {
  test(`${entry.path}: its own title, description and canonical address on a direct visit`, async ({
    page,
  }) => {
    await page.goto(entry.path);
    const meta = await metaOf(page);
    expect(meta.title).toBe(fullTitle(entry.meta.title));
    expect(meta.description).toEqual([entry.meta.description]);
    expect(normalised(meta.canonical)).toEqual([canonicalOf(entry.path)]);
    expect(normalised(meta.ogUrl)).toEqual([canonicalOf(entry.path)]);
    expect(meta.ogTitle).toEqual([fullTitle(entry.meta.title)]);
    // Indexable: nothing tells search engines to stay away.
    expect(meta.robots.filter((value) => /noindex/i.test(value ?? ''))).toEqual([]);
    expect(meta.h1).toBe(1);
    expect(meta.lang).toBe('en');
  });
}

test.describe('after in-app navigation', () => {
  test('each tab updates the title, description and canonical address, with no duplicates left behind', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    for (const entry of [...sectionPages.slice(1), sectionPages[0]!]) {
      await tabs(page)
        .and(page.locator(`[href="${entry.path}"]`))
        .click();
      await expect(page).toHaveURL((url) => url.pathname === entry.path);
      await expect(page).toHaveTitle(fullTitle(entry.meta.title));
      const meta = await metaOf(page);
      expect(meta.description, entry.path).toEqual([entry.meta.description]);
      expect(normalised(meta.canonical), entry.path).toEqual([canonicalOf(entry.path)]);
      expect(normalised(meta.ogUrl), entry.path).toEqual([canonicalOf(entry.path)]);
      expect(meta.h1, entry.path).toBe(1);
    }
  });

  test('opening a project page, then a trip page, updates them too', async ({ page }) => {
    const project = site.projects[0]!;
    const trip = site.trips[0]!;
    await page.goto('/workbench');
    await hydrated(page);
    await page.locator(`main a[href="${project.meta.path}"]`).first().click();
    await expect(page).toHaveTitle(fullTitle(project.meta.title));
    expect(normalised((await metaOf(page)).canonical)).toEqual([canonicalOf(project.meta.path)]);

    await tabs(page).and(page.locator('[href="/beyond-work"]')).click();
    await page.locator(`main a[href="${trip.meta.path}"]`).first().click();
    await expect(page).toHaveTitle(fullTitle(trip.meta.title));
    const meta = await metaOf(page);
    expect(normalised(meta.canonical)).toEqual([canonicalOf(trip.meta.path)]);
    expect(meta.description).toEqual([trip.meta.description]);
  });

  test("an anchored entry keeps its containing page's canonical address, direct or in-app", async ({
    page,
  }) => {
    const row = anchoredTimelineRows[0]!;
    await page.goto(`/timeline#${row.anchor}`);
    let meta = await metaOf(page);
    expect(normalised(meta.canonical)).toEqual([canonicalOf('/timeline')]);
    expect(meta.title).toBe(fullTitle(site.pages.timeline.meta.title));

    await page.goto('/');
    await hydrated(page);
    const link = page.locator('main a[href^="/timeline#"]').first();
    const id = new URL((await link.getAttribute('href')) ?? '', 'http://x').hash;
    await link.click();
    await expect(page).toHaveURL((url) => url.pathname === '/timeline' && url.hash === id);
    meta = await metaOf(page);
    expect(normalised(meta.canonical)).toEqual([canonicalOf('/timeline')]);
    expect(meta.title).toBe(fullTitle(site.pages.timeline.meta.title));
  });

  test('back and forward bring the right metadata back', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    await tabs(page).and(page.locator('[href="/workbench"]')).click();
    await expect(page).toHaveTitle(fullTitle(site.pages.workbench.meta.title));
    await tabs(page).and(page.locator('[href="/timeline"]')).click();
    await expect(page).toHaveTitle(fullTitle(site.pages.timeline.meta.title));
    await page.goBack();
    await expect(page).toHaveTitle(fullTitle(site.pages.workbench.meta.title));
    expect(normalised((await metaOf(page)).canonical)).toEqual([canonicalOf('/workbench')]);
    await page.goBack();
    await expect(page).toHaveTitle(fullTitle(site.pages.home.meta.title));
    await page.goForward();
    await expect(page).toHaveTitle(fullTitle(site.pages.workbench.meta.title));
  });
});

test.describe('the 404 view', () => {
  test.use({ expectedConsoleErrors: [/the server responded with a status of 404/] });

  test('has its own title and description, is not for indexing, and has no canonical address', async ({
    page,
  }) => {
    const response = await page.goto('/projects/nothing-here');
    expect(response?.status()).toBe(404);
    const meta = await metaOf(page);
    expect(meta.title).toBe(fullTitle(site.notFound.headline));
    expect(meta.description).toEqual([site.notFound.searchDescription]);
    expect(meta.canonical).toEqual([]);
    expect(meta.robots.some((value) => /noindex/i.test(value ?? ''))).toBe(true);
  });
});
