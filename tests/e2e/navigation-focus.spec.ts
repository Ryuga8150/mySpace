import { expect, hydrated, tabs, test } from './support/test.ts';
import { anchoredTimelineRows, headingOf, pages, site } from './support/site.ts';
import { focused, headingHasFocus } from './support/navigation.ts';

/**
 * D-062 / FR-GLB-11: after a page navigation (a tab, a project or trip page, Back or Forward) focus moves to the
 * page's `<h1>` inside `<main>`, with no visible outline and `tabindex="-1"` only while it holds focus; a
 * fragment that names an element gets focus instead; and nothing moves focus on the first load of a page
 * (apart from a fragment's target, which is the point of a fragment address).
 */

const byPath = (path: string) => {
  const found = pages.find((entry) => entry.path === path);
  if (!found) throw new Error(`no page ${path}`);
  return found;
};

const headingText = (page: import('@playwright/test').Page) =>
  page.locator('#main_content h1').first().innerText();

test.describe('the first load', () => {
  test('moves focus nowhere and leaves the heading as the page made it', async ({ page }) => {
    for (const entry of pages.slice(0, 6)) {
      await page.goto(entry.path);
      await hydrated(page);
      await page.waitForTimeout(150);
      expect((await focused(page)).tag, entry.path).toBe('body');
      await expect(page.locator('#main_content h1')).not.toHaveAttribute('tabindex', /.*/);
    }
  });
});

test.describe('after a page navigation', () => {
  test('a tab click puts focus on the new page’s <h1>, in <main>, and it stays there', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    for (const path of ['/workbench', '/timeline', '/beyond-work', '/whats-next', '/']) {
      await tabs(page)
        .and(page.locator(`[href="${path}"]`))
        .click();
      await expect.poll(() => headingHasFocus(page), { message: `focus on ${path}` }).toBe(true);
      expect(await headingText(page)).toBe(headingOf(byPath(path)));
      expect((await focused(page)).inMain).toBe(true);
      // Nothing steals it afterwards (the router's own scroll and focus work, the page fade).
      await page.waitForTimeout(300);
      expect(await headingHasFocus(page), `still focused on ${path}`).toBe(true);
    }
  });

  test('the heading is focusable only while it has focus, and shows no outline', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    await tabs(page).and(page.locator('[href="/workbench"]')).click();
    await expect.poll(() => headingHasFocus(page)).toBe(true);
    const heading = page.locator('#main_content h1').first();
    await expect(heading).toHaveAttribute('tabindex', '-1');
    expect(await heading.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
    // Moving on (the next Tab) takes focus off it, and the heading goes back to being plain text.
    await page.keyboard.press('Tab');
    await expect.poll(() => headingHasFocus(page)).toBe(false);
    await expect(heading).not.toHaveAttribute('tabindex', /.*/);
    expect(await heading.evaluate((el) => (el as HTMLElement).style.outline)).toBe('');
  });

  test('works from the keyboard: Enter on a tab, then the next Tab goes into the page', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    await tabs(page).and(page.locator('[href="/timeline"]')).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => headingHasFocus(page)).toBe(true);
    await page.keyboard.press('Tab');
    const next = await focused(page);
    expect(next.tag).not.toBe('body');
    expect(next.inMain || next.tag === 'a').toBe(true);
  });

  test('opening a project page, then a trip page, focuses their headings', async ({ page }) => {
    const project = site.projects[0]!;
    const trip = site.trips[0]!;
    await page.goto('/workbench');
    await hydrated(page);
    await page.locator(`main a[href="${project.meta.path}"]`).first().click();
    await expect.poll(() => headingHasFocus(page)).toBe(true);
    expect(await headingText(page)).toBe(project.meta.title);

    await tabs(page).and(page.locator('[href="/beyond-work"]')).click();
    await page.locator(`main a[href="${trip.meta.path}"]`).first().click();
    await expect.poll(() => headingHasFocus(page)).toBe(true);
    expect(await headingText(page)).toBe(trip.meta.title);
  });

  test('Back and Forward focus the heading of the page they restore', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    const path = ['/', '/workbench', '/timeline', '/beyond-work'];
    for (const next of path.slice(1))
      await tabs(page)
        .and(page.locator(`[href="${next}"]`))
        .click();
    await expect.poll(() => headingHasFocus(page)).toBe(true);

    for (const back of [...path].reverse().slice(1)) {
      await page.goBack();
      await expect(page.locator('#main_content h1').first()).toHaveText(headingOf(byPath(back)));
      await expect.poll(() => headingHasFocus(page), { message: `back to ${back}` }).toBe(true);
    }
    for (const forward of path.slice(1)) {
      await page.goForward();
      await expect(page.locator('#main_content h1').first()).toHaveText(headingOf(byPath(forward)));
      await expect
        .poll(() => headingHasFocus(page), { message: `forward to ${forward}` })
        .toBe(true);
    }
  });
});

test.describe('fragments', () => {
  const row = anchoredTimelineRows[0]!;

  test('an address with a fragment focuses what it names, on a direct visit', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await page.goto(`/timeline#${row.anchor}`);
    await hydrated(page);
    await expect.poll(async () => (await focused(page)).id).toBe(row.anchor);
    await expect(page.locator(`[id="${row.anchor}"]`)).toBeInViewport();
    // It is made focusable only while it holds focus.
    await page.keyboard.press('Tab');
    await expect(page.locator(`[id="${row.anchor}"]`)).not.toHaveAttribute('tabindex', /.*/);
  });

  test('an in-app link with a fragment focuses what it names, not the heading', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await page.goto('/');
    await hydrated(page);
    await page.locator(`main a[href="/timeline#${row.anchor}"]`).first().click();
    await expect.poll(async () => (await focused(page)).id).toBe(row.anchor);
    await expect(page.locator(`[id="${row.anchor}"]`)).toBeInViewport();
  });

  test('Back to a page with a fragment focuses the fragment again', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await page.goto('/');
    await hydrated(page);
    await page.locator(`main a[href="/timeline#${row.anchor}"]`).first().click();
    await expect.poll(async () => (await focused(page)).id).toBe(row.anchor);
    await tabs(page).and(page.locator('[href="/workbench"]')).click();
    await expect.poll(() => headingHasFocus(page)).toBe(true);
    await page.goBack();
    await expect.poll(async () => (await focused(page)).id).toBe(row.anchor);
  });

  test('a fragment that names nothing does not break: the page opens, and in-app focus goes to the heading', async ({
    page,
  }) => {
    const response = await page.goto('/timeline#no-such-entry');
    expect(response?.status()).toBe(200);
    await hydrated(page);
    await expect(page.locator('h1')).toHaveText(site.pages.timeline.headline);
    expect((await focused(page)).tag).toBe('body');

    // In-app: write the address the way a router push would, by clicking a tab, then a hash-only change.
    await tabs(page).and(page.locator('[href="/workbench"]')).click();
    await expect.poll(() => headingHasFocus(page)).toBe(true);
    await page.evaluate(() => {
      location.hash = '#also-nothing';
    });
    await expect(page).toHaveURL(/#also-nothing$/);
    expect(await headingHasFocus(page)).toBe(true);
  });

  test('a plain #link on the page (the skip link) focuses what it names', async ({ page }) => {
    await page.goto('/workbench');
    await hydrated(page);
    await page.keyboard.press('Tab');
    expect((await focused(page)).text).toMatch(/skip/i);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await focused(page)).id).toBe('main_content');
  });
});
