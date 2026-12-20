import { expect, test } from './support/test.ts';
import { UNKNOWN_PATHS, headingOf, pages, site } from './support/site.ts';

/**
 * FR-GLB-05 and FR-GLB-09, evaluation.md §14 item 7: every route answers 200, directly and on refresh;
 * an unknown address answers a real HTTP 404 (the status code, not just the screen), with no catch-all
 * rewrite; clean addresses work.
 */

test.describe('every canonical page', () => {
  for (const entry of pages) {
    test(`${entry.path} returns 200, directly and on refresh`, async ({ page, request }) => {
      const direct = await request.get(entry.path);
      expect(direct.status()).toBe(200);
      expect(direct.headers()['content-type']).toContain('text/html');

      const response = await page.goto(entry.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveText(headingOf(entry));

      const reloaded = await page.reload();
      expect(reloaded?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveText(headingOf(entry));
      expect(new URL(page.url()).pathname).toBe(entry.path);
    });
  }

  test('the page list covers the five sections, every project and every trip', () => {
    expect(pages.filter((entry) => entry.kind === 'section')).toHaveLength(5);
    expect(pages.filter((entry) => entry.kind === 'project')).toHaveLength(site.projects.length);
    expect(pages.filter((entry) => entry.kind === 'trip')).toHaveLength(site.trips.length);
    expect(site.projects.length).toBeGreaterThan(0);
    expect(site.trips.length).toBeGreaterThan(0);
  });
});

test.describe('clean addresses', () => {
  test('a page opened with its file extension or a trailing slash redirects to its clean address', async ({
    request,
  }) => {
    for (const entry of pages.filter((candidate) => candidate.path !== '/')) {
      for (const variant of [`${entry.path}.html`, `${entry.path}/`]) {
        const response = await request.get(variant, { maxRedirects: 0 });
        expect(response.status(), variant).toBe(308);
        expect(response.headers()['location'], variant).toBe(entry.path);
      }
    }
    const home = await request.get('/index.html', { maxRedirects: 0 });
    expect(home.status()).toBe(308);
    expect(home.headers()['location']).toBe('/');
  });

  test('following those redirects ends on the page itself', async ({ page }) => {
    const response = await page.goto('/workbench.html');
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/workbench');
  });
});

test.describe('unknown addresses', () => {
  for (const path of UNKNOWN_PATHS) {
    test(`${path} returns HTTP 404, with the 404 view and no redirect`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(404);
      const text = await response.text();
      expect(text).toContain(site.notFound.headline);
    });
  }

  test('there is no catch-all rewrite: an unknown address never returns the Home page', async ({
    request,
  }) => {
    const home = await (await request.get('/')).text();
    for (const path of UNKNOWN_PATHS) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(404);
      expect(await response.text(), path).not.toBe(home);
    }
  });

  test('an unknown page asset is a 404 too, not an empty 200', async ({ request }) => {
    expect((await request.get('/_next/static/chunks/not-there.js')).status()).toBe(404);
    expect((await request.get('/workbench.txt.nope')).status()).toBe(404);
  });

  test('an ID that no project has returns 404, next to one that does', async ({ request }) => {
    const known = site.projects[0]?.meta.path ?? '';
    expect((await request.get(known)).status()).toBe(200);
    expect((await request.get(`${known}-unlisted`)).status()).toBe(404);
  });
});

test.describe('the sitemap', () => {
  test('lists exactly the canonical pages, at the site origin, and not the 404 or any fragment', async ({
    request,
  }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);
    const xml = await response.text();
    const listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    // Each page in its one canonical form, the form its own <link rel="canonical"> has (metadata.spec.ts):
    // Home is the bare origin, the rest have no trailing slash.
    const expected = pages.map((entry) =>
      entry.path === '/' ? site.build.origin : `${site.build.origin}${entry.path}`,
    );
    expect([...listed].sort()).toEqual([...expected].sort());
    expect(listed.some((url) => url?.includes('#') || url?.includes('404'))).toBe(false);
  });
});
