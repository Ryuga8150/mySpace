import type { Page } from '@playwright/test';
import { expect, hydrated, test } from './support/test.ts';
import { headingOf, pages, site } from './support/site.ts';
import { squeeze, textsOf } from './support/strings.ts';

/**
 * D-063, FR-GLB-12, evaluation.md §14 item 7 ("the no-script behaviour"): every page is complete HTML. With
 * JavaScript off, each page shows its whole content: the same text as with JavaScript on.
 */

test.describe('with JavaScript disabled', () => {
  test.use({
    javaScriptEnabled: false,
    // Chrome logs a 404 document itself as a console error; only the 404 test below loads one.
    expectedConsoleErrors: [/the server responded with a status of 404/],
  });

  /**
   * The text of the header, main and footer, as the eye reads it. The pieces that need scripts (the tidy toggle,
   * the clock) are marked `data-script-only` and are hidden by the stylesheet when scripts are off; with scripts
   * on they are hidden here, so the two readings compare what the page has in common.
   */
  const readable = async (page: Page, scripted = false): Promise<string> => {
    if (scripted) await page.addStyleTag({ content: '[data-script-only]{display:none!important}' });
    return squeeze(await page.locator('body').innerText());
  };

  for (const entry of pages) {
    test(`${entry.path} shows its whole content, the same as with scripts on`, async ({
      page,
      browser,
      baseURL,
    }) => {
      const response = await page.goto(entry.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveText(headingOf(entry));
      const withoutScripts = await readable(page);

      // Every title and headline of this page's data is in its HTML.
      const slice =
        entry.kind === 'section'
          ? site.pages[entry.id as keyof typeof site.pages]
          : [...site.projects, ...site.trips].find(
              (candidate) => candidate.meta.path === entry.path,
            );
      const titles = textsOf(slice);
      expect(titles.length).toBeGreaterThan(0);
      for (const title of titles) {
        expect(withoutScripts, `"${title}" on ${entry.path}`).toContain(squeeze(title));
      }

      // The same page with scripts on (outside requests refused: only text is compared).
      const context = await browser.newContext({ baseURL, javaScriptEnabled: true });
      await context.route(
        (url) => /^https?:$/.test(url.protocol) && url.origin !== new URL(baseURL ?? '').origin,
        (route) => route.abort(),
      );
      const scripted = await context.newPage();
      await scripted.goto(entry.path);
      await hydrated(scripted);
      const withScripts = await readable(scripted, true);
      await context.close();
      expect(withoutScripts).toBe(withScripts);
    });
  }

  test('the owner, one line, the résumé link and the contact links are there on every page (FR-GLB-12)', async ({
    page,
  }) => {
    for (const entry of pages) {
      await page.goto(entry.path);
      await expect(page.locator('header')).toContainText(site.site.ownerName);
      await expect(page.getByRole('link', { name: /Résumé/ })).toHaveAttribute(
        'href',
        site.site.resumeUrl,
      );
      await expect(page.locator('footer').getByRole('link')).toHaveCount(4);
      await expect(page.locator('h1')).toBeVisible();
    }
  });

  test('the tabs are real links: following each one loads that page', async ({ page }) => {
    await page.goto('/');
    for (const path of ['/workbench', '/timeline', '/beyond-work', '/whats-next', '/']) {
      await page.locator(`nav[aria-label="Main"] a[href="${path}"]`).click();
      await expect(page).toHaveURL((url) => url.pathname === path);
      const target = pages.find((entry) => entry.path === path)!;
      await expect(page.locator('h1')).toHaveText(headingOf(target));
    }
  });

  test('the 404 view works too', async ({ page }) => {
    const response = await page.goto('/no-such-page');
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText(site.notFound.headline);
  });
});
