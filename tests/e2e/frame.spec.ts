import { expect, hydrated, tabs, test } from './support/test.ts';
import { UNKNOWN_PATHS, fullTitle, pages, site } from './support/site.ts';

/**
 * The frame on every page, and the 404 view in a real browser: FR-GLB-01 (five tabs on every page, including
 * the 404), FR-GLB-03 (the résumé link in the header), FR-GLB-04 (contact links, no phone number), FR-GLB-09
 * (the 404 view: links to Home and every section, not for indexing, a real 404 status) and D-151 (the SAMPLE
 * DATA banner on a build from fixtures).
 */

test.describe('the frame', () => {
  for (const entry of pages) {
    test(`${entry.path}: banner, tabs, résumé link and contact links`, async ({ page }) => {
      await page.goto(entry.path);
      const header = page.locator('header');
      const footer = page.locator('footer');

      // D-151: a build from fixtures says so on every page, and a real build never does.
      const banner = page.locator('[data-banner="sample-data"]');
      if (site.build.sampleData) {
        await expect(banner).toBeVisible();
        await expect(banner).toContainText('SAMPLE DATA');
      } else {
        await expect(banner).toHaveCount(0);
      }
      await expect(page.locator('[data-banner="preview"]')).toHaveCount(0);

      await expect(tabs(page)).toHaveCount(5);
      await expect(header.getByRole('link', { name: /Résumé/ })).toHaveAttribute(
        'href',
        site.site.resumeUrl,
      );
      await expect(header.getByText(site.site.ownerName).first()).toBeVisible();

      const { email, linkedin, github, leetcode } = site.site.contact;
      for (const [name, href] of [
        ['Email', email],
        ['LinkedIn', linkedin],
        ['GitHub', github],
        ['LeetCode', leetcode],
      ] as const) {
        await expect(footer.getByRole('link', { name })).toHaveAttribute('href', href);
      }
    });
  }

  test('no page links to a phone number', async ({ page }) => {
    for (const entry of pages) {
      await page.goto(entry.path);
      const schemes = await page
        .locator('a[href]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
      expect(
        schemes.filter((href) => /^(tel|sms|callto|whatsapp):/i.test(href)),
        entry.path,
      ).toEqual([]);
    }
  });

  test('every link to a page of this site leads to a page that exists', async ({
    page,
    request,
  }) => {
    const known = new Set(pages.map((entry) => entry.path));
    for (const entry of pages) {
      await page.goto(entry.path);
      const hrefs = await page
        .locator('a[href^="/"]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
      for (const href of new Set(hrefs)) {
        const path = href.split('#')[0] ?? '';
        expect(known.has(path), `${entry.path} links to ${href}`).toBe(true);
      }
    }
    expect((await request.get('/')).status()).toBe(200);
  });
});

test.describe('the 404 view', () => {
  // Chrome logs the 404 document itself as a console error: that is the point of these tests.
  test.use({ expectedConsoleErrors: [/the server responded with a status of 404/] });

  for (const path of UNKNOWN_PATHS) {
    test(`${path}: HTTP 404, the view, the frame, not for indexing`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);

      await expect(page.locator('h1')).toHaveText(site.notFound.headline);
      await expect(page.locator('main')).toContainText(site.notFound.intro);
      await expect(page).toHaveTitle(fullTitle(site.notFound.headline));
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
        'content',
        /noindex/,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);

      // FR-GLB-01: the five tabs are on the 404 too. FR-GLB-09: it links to Home and every section.
      await expect(tabs(page)).toHaveCount(5);
      const options = page.getByRole('list', { name: 'Where to go' }).getByRole('link');
      await expect(options).toHaveCount(5);
      const hrefs = await options.evaluateAll((links) =>
        links.map((link) => link.getAttribute('href')),
      );
      expect(hrefs).toEqual(['/', '/workbench', '/timeline', '/beyond-work', '/whats-next']);
      await expect(page.locator('footer')).toBeVisible();
    });
  }

  test('a link on the 404 view opens that page without leaving the site', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');
    await hydrated(page);
    await page
      .getByRole('list', { name: 'Where to go' })
      .getByRole('link', { name: 'Timeline' })
      .click();
    await expect(page).toHaveURL((url) => url.pathname === '/timeline');
    await expect(page.locator('h1')).toHaveText(site.pages.timeline.headline);
  });
});
