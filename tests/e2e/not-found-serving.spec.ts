import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from './support/test.ts';
import { UNKNOWN_PATHS, repoRoot, site } from './support/site.ts';

/**
 * FR-GLB-09, judged by how the 404 is served (M2 T7), not only by what the export writes. The export writes
 * `404.html` (the view) and also `_not-found.html` and its data files, because Next prerenders its not-found route
 * at that address too. The test server behaves like Vercel (vercel.json's routes, then the files, then the
 * error step), so what it answers here is what a visitor and a crawler get:
 *
 *  - an unknown address: a real HTTP 404 whose body is `404.html`, never a redirect and never another page;
 *  - `/404` and `/_not-found`, which are real files with clean addresses: served, but never indexable (one
 *    `noindex` robots tag, no canonical address) and never in the sitemap;
 *  - `404.html` and `_not-found.html` themselves redirect to those clean addresses, like every page;
 *  - `404.html` stays in the export.
 *
 * Vercel's own handling of `/404` is read again on staging at M5 (it may answer that one address with a 404
 * status; either way the page stays noindex).
 */

const out = (file: string) => path.join(repoRoot, 'out', file);
const FILE_ADDRESSES = ['/404', '/_not-found'];

test.describe('what the export writes', () => {
  test('404.html stays, and it is the 404 view, not for indexing, with no canonical address', () => {
    expect(existsSync(out('404.html'))).toBe(true);
    const html = readFileSync(out('404.html'), 'utf8');
    expect(html).toContain(site.notFound.headline);
    expect([...html.matchAll(/<meta name="robots" content="([^"]*)"/g)].map((m) => m[1])).toEqual([
      'noindex',
    ]);
    expect(html).not.toContain('rel="canonical"');
  });

  test('the not-found route is written under its own name too, with the same page', () => {
    expect(readFileSync(out('_not-found.html'), 'utf8')).toBe(
      readFileSync(out('404.html'), 'utf8'),
    );
  });
});

test.describe('an unknown address', () => {
  for (const unknown of UNKNOWN_PATHS) {
    test(`${unknown}: 404 with the 404 page's own bytes and the site's headers`, async ({
      request,
    }) => {
      const response = await request.get(unknown, { maxRedirects: 0 });
      expect(response.status()).toBe(404);
      const headers = response.headers();
      expect(headers['content-type']).toBe('text/html; charset=utf-8');
      expect(headers['location']).toBeUndefined();
      // The headers every page gets come from vercel.json, on the 404 too.
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['x-frame-options']).toBe('DENY');
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      // Always revalidated, so a page that is later added is never hidden by a cached 404.
      expect(headers['cache-control']).toBe('public, max-age=0, must-revalidate');
      expect(await response.text()).toBe(readFileSync(out('404.html'), 'utf8'));
    });
  }

  test('a HEAD request gets the same status and headers, and no body', async ({ request }) => {
    const response = await request.head('/this-page-does-not-exist', { maxRedirects: 0 });
    expect(response.status()).toBe(404);
    expect(response.headers()['content-type']).toBe('text/html; charset=utf-8');
    expect(await response.body()).toHaveLength(0);
  });

  test('a trailing slash or an extension redirects first, then the real 404 is served', async ({
    request,
  }) => {
    for (const variant of ['/this-page-does-not-exist/', '/this-page-does-not-exist.html']) {
      const first = await request.get(variant, { maxRedirects: 0 });
      expect(first.status(), variant).toBe(308);
      expect(first.headers()['location'], variant).toBe('/this-page-does-not-exist');
      expect((await request.get(variant)).status(), variant).toBe(404);
    }
  });

  test('a page file that does not exist is a 404, not a 200 or a redirect to Home', async ({
    request,
  }) => {
    for (const unknown of ['/index.php', '/robots.txt', '/favicon.ico']) {
      const response = await request.get(unknown, { maxRedirects: 0 });
      expect(response.status(), unknown).toBe(404);
      expect(response.headers()['location'], unknown).toBeUndefined();
    }
  });
});

test.describe('/404 and /_not-found, which exist as files', () => {
  for (const address of FILE_ADDRESSES) {
    test(`${address} is the 404 page, marked noindex, with no canonical address`, async ({
      request,
    }) => {
      const response = await request.get(address, { maxRedirects: 0 });
      // As served by the test server (a file at its clean address). Never a redirect or a server error.
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toBe('text/html; charset=utf-8');
      const html = await response.text();
      expect(html).toBe(readFileSync(out('404.html'), 'utf8'));
      expect([...html.matchAll(/<meta name="robots" content="([^"]*)"/g)].map((m) => m[1])).toEqual(
        ['noindex'],
      );
      expect(html).not.toContain('rel="canonical"');
    });

    test(`${address}.html and ${address}/ redirect to ${address}`, async ({ request }) => {
      for (const variant of [`${address}.html`, `${address}/`]) {
        const response = await request.get(variant, { maxRedirects: 0 });
        expect(response.status(), variant).toBe(308);
        expect(response.headers()['location'], variant).toBe(address);
      }
    });
  }

  test('neither is in the sitemap, and nothing in it names a not-found address', async ({
    request,
  }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    for (const address of FILE_ADDRESSES) expect(xml).not.toContain(address);
    expect(xml).not.toMatch(/404|not-found/i);
  });

  test('the page itself, opened in a browser, shows the 404 view with the frame', async ({
    page,
  }) => {
    for (const address of FILE_ADDRESSES) {
      await page.goto(address);
      await expect(page.locator('h1')).toHaveText(site.notFound.headline);
      await expect(page.locator('nav[aria-label="Main"] a')).toHaveCount(5);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    }
  });
});
