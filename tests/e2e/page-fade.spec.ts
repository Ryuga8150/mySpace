import type { Page } from '@playwright/test';
import { expect, hydrated, tabs, test } from './support/test.ts';

/**
 * The page-navigation fade (D-079, FR-GLB-11): 150 ms on in-app page navigation, and nowhere else. Not on the
 * first load (it would delay the largest contentful paint), not on a fragment-only change, not under reduced
 * motion, and it never remounts the frame or moves anything.
 */

/** Records every animation start, with its name and what it ran on, from before any script of the page. */
async function recordAnimations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __runs: string[] };
    w.__runs = [];
    document.addEventListener(
      'animationstart',
      (event) => {
        const target = event.target instanceof Element ? event.target : null;
        w.__runs.push(
          `${(event as AnimationEvent).animationName} on ${target?.tagName.toLowerCase()}`,
        );
      },
      true,
    );
  });
}
const runs = (page: Page) =>
  page.evaluate(() => (window as unknown as { __runs: string[] }).__runs);

test.describe('the page fade', () => {
  test('does not run on the first load', async ({ page }) => {
    await recordAnimations(page);
    await page.goto('/');
    await hydrated(page);
    await page.waitForTimeout(400);
    expect(await runs(page)).toEqual([]);
    expect(await page.locator('main > div[data-fade]').count()).toBe(0);
  });

  test('runs once on each in-app page navigation, over the page and not the frame', async ({
    page,
  }) => {
    await recordAnimations(page);
    await page.goto('/');
    await hydrated(page);
    // Mark the frame: if the fade remounted it, the mark would be gone.
    await page.evaluate(() => {
      document.querySelector('header')?.setAttribute('data-test-mark', 'same-frame');
    });

    await tabs(page).nth(1).click();
    await expect.poll(() => runs(page)).toHaveLength(1);
    expect((await runs(page))[0]).toMatch(/fade.* on div$/);
    // The page is the faded element, inside <main>: the header and footer are outside it.
    await expect(page.locator('main > div[data-fade]')).toHaveCount(1);
    await expect(page.locator('header')).toHaveAttribute('data-test-mark', 'same-frame');

    // The next navigation fades again (a new animation, not the old one still holding).
    await tabs(page).nth(2).click();
    await expect.poll(() => runs(page)).toHaveLength(2);
    await page.waitForTimeout(400);
    expect(await runs(page)).toHaveLength(2);
  });

  test('does not run on a fragment-only change', async ({ page }) => {
    await recordAnimations(page);
    await page.goto('/');
    await hydrated(page);
    await page.evaluate(() => {
      location.hash = '#main_content';
    });
    await expect(page).toHaveURL(/#main_content$/);
    await page.waitForTimeout(400);
    expect(await runs(page)).toEqual([]);
  });

  test('moves nothing: the page does not shift while it fades', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    const top = () => page.locator('h1').evaluate((h) => h.getBoundingClientRect().top);
    await tabs(page).nth(1).click();
    await expect(page.locator('main > div[data-fade]')).toHaveCount(1);
    const first = await top();
    await page.waitForTimeout(300);
    expect(await top()).toBe(first);
  });

  test.describe('under reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('never runs', async ({ page }) => {
      await recordAnimations(page);
      await page.goto('/');
      await hydrated(page);
      await tabs(page).nth(1).click();
      await expect(page).not.toHaveURL(/\/$/);
      await page.waitForTimeout(400);
      expect(await runs(page)).toEqual([]);
    });
  });
});
