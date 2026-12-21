import { expect, test } from './support/test.ts';

/**
 * The 404 view's own shell (M2 T7). The checks that hold for every page, the 404 included, are in
 * section-shells.spec.ts; this is what only the 404 view has: the styled header and no settling wrapper.
 */

test.describe('the 404 view', () => {
  test.use({ expectedConsoleErrors: [/the server responded with a status of 404/] });

  test('has the styled header and no settling wrapper (it has no scraps)', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');
    await expect(page.locator('h1')).toHaveCount(1);
    const family = await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily);
    expect(family).toMatch(/Instrument Serif|serif/i);
    await expect(page.locator('main [data-settle-key]')).toHaveCount(0);
  });
});
