import type { Page } from '@playwright/test';
import { expect, hydrated, test } from './support/test.ts';

/**
 * The pre-paint script, on the real built site (T4, D-041): `data-js` is set first, `data-tidy` follows from the
 * tab's storage, both before the first paint, and nothing in React has to agree about it afterwards (the page
 * hydrates with no error: the support test fixture fails any console error, and so any hydration mismatch).
 */

/** Records when `data-js` and `data-tidy` were set, and the time of the first paint. */
async function watchAttributes(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __attributes: Array<[string, number]> };
    w.__attributes = [];
    new MutationObserver((records) => {
      for (const record of records) {
        if (record.attributeName !== null)
          w.__attributes.push([record.attributeName, performance.now()]);
      }
    }).observe(document, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-js', 'data-tidy'],
    });
  });
}

const attributes = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { __attributes: Array<[string, number]> }).__attributes,
  );
const firstPaint = (page: Page) =>
  page.evaluate(() => performance.getEntriesByName('first-paint')[0]?.startTime ?? Infinity);

test.describe('the pre-paint script', () => {
  test('sets data-js first and before the first paint, and no data-tidy in a new tab', async ({
    page,
  }) => {
    await watchAttributes(page);
    await page.goto('/');
    await hydrated(page);
    const seen = await attributes(page);
    expect(seen.map(([name]) => name)).toEqual(['data-js']);
    expect(seen[0]?.[1] ?? Infinity).toBeLessThan(await firstPaint(page));
    await expect(page.locator('html')).not.toHaveAttribute('data-tidy', /.*/);
  });

  test('a reload with tidy mode on sets data-tidy before the first paint, after data-js, with no hydration error', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    await page.evaluate(() => sessionStorage.setItem('myspace:tidy', 'on'));

    await watchAttributes(page);
    await page.reload();
    await hydrated(page);
    const seen = await attributes(page);
    expect(seen.map(([name]) => name)).toEqual(['data-js', 'data-tidy']);
    const painted = await firstPaint(page);
    for (const [, time] of seen) expect(time).toBeLessThan(painted);
    await expect(page.locator('html')).toHaveAttribute('data-tidy', 'on');
    // The page is still the same page, and still works after hydration.
    await expect(page.locator('h1')).toBeVisible();
  });

  test('tidy mode stays on when the visitor moves to another page in the tab', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    await page.evaluate(() => sessionStorage.setItem('myspace:tidy', 'on'));
    await page.reload();
    await hydrated(page);
    await page.locator('nav[aria-label="Main"] a').nth(1).click();
    await expect(page).not.toHaveURL(/\/$/);
    await expect(page.locator('html')).toHaveAttribute('data-tidy', 'on');
  });

  test('a throwing sessionStorage still leaves data-js set, shows the scrapbook and raises no error', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() {
          throw new DOMException('The operation is insecure.', 'SecurityError');
        },
      });
    });
    await page.goto('/');
    await hydrated(page);
    await expect(page.locator('html')).toHaveAttribute('data-js', '');
    await expect(page.locator('html')).not.toHaveAttribute('data-tidy', /.*/);
    await expect(page.locator('h1')).toBeVisible();
  });

  test.describe('without scripts', () => {
    test.use({ javaScriptEnabled: false });

    test('there is no data-js and no data-tidy', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).not.toHaveAttribute('data-js', /.*/);
      await expect(page.locator('html')).not.toHaveAttribute('data-tidy', /.*/);
      await expect(page.locator('h1')).toBeVisible();
    });
  });
});
