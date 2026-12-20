import type { Page } from '@playwright/test';
import { expect, hydrated, test } from './support/test.ts';
import { headingOf, pages, site } from './support/site.ts';
import {
  clickWithoutScrolling,
  headingHasFocus,
  scrollRange,
  scrollTo,
  scrollY,
} from './support/navigation.ts';

/**
 * D-062 / FR-GLB-11: scroll position is saved per history step and restored on Back and Forward (and on a reload
 * in the same tab); a new page navigation starts at the top, unless its fragment names something. The viewport
 * is short so every page scrolls.
 */

test.use({ viewport: { width: 390, height: 420 } });

const byPath = (path: string) => pages.find((entry) => entry.path === path)!;

/** Opens a page and checks it is tall enough to test scrolling on. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await hydrated(page);
  expect(await scrollRange(page), `${path} must scroll for these tests`).toBeGreaterThan(500);
}

/** Navigates in-app by clicking a link, without scrolling the page first. */
async function go(page: Page, path: string) {
  await clickWithoutScrolling(page, `nav[aria-label="Main"] a[href="${path}"]`);
  await expect(page).toHaveURL((url) => url.pathname === path);
  await expect(page.locator('#main_content h1').first()).toHaveText(headingOf(byPath(path)));
}

test.describe('scroll position', () => {
  test('the scripts take over scroll restoration', async ({ page }) => {
    await page.goto('/workbench');
    await hydrated(page);
    await expect.poll(() => page.evaluate(() => history.scrollRestoration)).toBe('manual');
  });

  test('a new page starts at the top, whatever the last page’s scroll position was', async ({
    page,
  }) => {
    await open(page, '/workbench');
    await scrollTo(page, 400);
    await go(page, '/timeline');
    await expect.poll(() => scrollY(page)).toBe(0);
    // Also when the old position would still show the top of the new page (the router leaves it alone then).
    await scrollTo(page, 60);
    await go(page, '/beyond-work');
    await expect.poll(() => scrollY(page)).toBe(0);
  });

  test('Back restores where the page was, and Forward where the next page was', async ({
    page,
  }) => {
    await open(page, '/workbench');
    await scrollTo(page, 420);
    await go(page, '/timeline');
    await scrollTo(page, 250);
    await go(page, '/beyond-work');
    await expect.poll(() => scrollY(page)).toBe(0);

    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === '/timeline');
    await expect.poll(() => scrollY(page)).toBe(250);
    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === '/workbench');
    await expect.poll(() => scrollY(page)).toBe(420);

    await page.goForward();
    await expect(page).toHaveURL((url) => url.pathname === '/timeline');
    await expect.poll(() => scrollY(page)).toBe(250);
    await page.goForward();
    await expect(page).toHaveURL((url) => url.pathname === '/beyond-work');
    await expect.poll(() => scrollY(page)).toBe(0);
  });

  test('is saved per history step: the same page visited twice keeps two positions', async ({
    page,
  }) => {
    await open(page, '/workbench');
    await scrollTo(page, 150);
    await go(page, '/timeline');
    await go(page, '/workbench'); // a new step for the same page: starts at the top
    await expect.poll(() => scrollY(page)).toBe(0);
    await scrollTo(page, 500);
    await go(page, '/beyond-work');

    await page.goBack(); // the second visit
    await expect.poll(() => scrollY(page)).toBe(500);
    await page.goBack(); // the timeline
    await expect(page).toHaveURL((url) => url.pathname === '/timeline');
    await page.goBack(); // the first visit
    await expect(page).toHaveURL((url) => url.pathname === '/workbench');
    await expect.poll(() => scrollY(page)).toBe(150);
  });

  test('a project page opened from the Workbench: Back returns to the Workbench where it was', async ({
    page,
  }) => {
    const project = site.projects[0]!;
    await open(page, '/workbench');
    await scrollTo(page, 300);
    await clickWithoutScrolling(page, `main a[href="${project.meta.path}"]`);
    await expect(page).toHaveURL((url) => url.pathname === project.meta.path);
    await expect.poll(() => scrollY(page)).toBe(0);
    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === '/workbench');
    await expect.poll(() => scrollY(page)).toBe(300);
  });

  test('a reload in the same tab comes back to the same position, on a visited step', async ({
    page,
  }) => {
    await open(page, '/workbench');
    await go(page, '/timeline');
    await scrollTo(page, 330);
    // Give the position a moment to be written to this tab's storage.
    await page.waitForTimeout(400);
    await page.reload();
    await hydrated(page);
    await expect.poll(() => scrollY(page)).toBe(330);
    // And Back from there still restores the page before it.
    await go(page, '/beyond-work');
    await page.goBack();
    await expect.poll(() => scrollY(page)).toBe(330);
  });

  test('a position saved before the page is left is the last one, not one the page change produced', async ({
    page,
  }) => {
    await open(page, '/workbench');
    await scrollTo(page, 380);
    await go(page, '/timeline'); // the router resets scroll while swapping pages
    await go(page, '/whats-next');
    await page.goBack();
    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === '/workbench');
    await expect.poll(() => scrollY(page)).toBe(380);
  });

  /**
   * Workbench scrolled to 400, then the Timeline, then a reload (so the router has nothing cached), then a Back
   * whose Workbench payload is held back for 2.5 s: the Back is still in flight when this returns.
   */
  async function backInFlight(page: Page) {
    await open(page, '/workbench');
    await scrollTo(page, 400);
    await go(page, '/timeline');
    await page.waitForTimeout(400); // the Workbench position is saved
    await page.reload();
    await hydrated(page);
    await page.route(/\/workbench\.txt/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.continue();
    });
    await page.goBack();
  }

  async function expectLandsOnTopOf(page: Page, path: string) {
    await expect(page).toHaveURL((url) => url.pathname === path);
    await expect(page.locator('#main_content h1').first()).toHaveText(headingOf(byPath(path)));
    await page.waitForTimeout(3000); // long enough for the abandoned Back's data to arrive
    expect(await scrollY(page)).toBe(0);
    expect(new URL(page.url()).pathname).toBe(path);
  }

  test('a Back still loading, abandoned for a link to another page, does not leak its position', async ({
    page,
  }) => {
    await backInFlight(page);
    await clickWithoutScrolling(page, 'nav[aria-label="Main"] a[href="/beyond-work"]');
    await expectLandsOnTopOf(page, '/beyond-work');
  });

  test('a Back still loading, abandoned by the router (no click), does not leak its position either', async ({
    page,
  }) => {
    // Only the page's path check can catch this: there is no click to clear the note.
    await backInFlight(page);
    await page.evaluate(() =>
      (
        window as unknown as { next: { router: { push: (href: string) => void } } }
      ).next.router.push('/beyond-work'),
    );
    await expectLandsOnTopOf(page, '/beyond-work');
  });

  test('a Back still loading, asked for again by a link to the same page, starts that page at the top', async ({
    page,
  }) => {
    // Only the click clears this: the page that lands is the one the note names, so the path check passes it.
    await backInFlight(page);
    await clickWithoutScrolling(page, 'nav[aria-label="Main"] a[href="/workbench"]');
    await page.waitForTimeout(3200);
    await expect(page.locator('#main_content h1').first()).toHaveText(
      headingOf(byPath('/workbench')),
    );
    expect(await scrollY(page)).toBe(0);
  });

  test('a link that does not open a page (the skip link) leaves a Back still loading alone', async ({
    page,
  }) => {
    await backInFlight(page);
    await clickWithoutScrolling(page, 'a[href="#main_content"]');
    await expect(page.locator('#main_content h1').first()).toHaveText(
      headingOf(byPath('/workbench')),
    );
    await expect.poll(() => scrollY(page), { timeout: 8000 }).toBe(400);
  });

  test('stops restoring the moment the visitor scrolls themselves', async ({ page }) => {
    await open(page, '/workbench');
    await scrollTo(page, 400);
    await go(page, '/timeline');
    await page.goBack();
    await expect.poll(() => scrollY(page)).toBe(400);
    await page.mouse.wheel(0, 120);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(400);
    await page.waitForTimeout(200);
    expect(await scrollY(page)).toBeGreaterThan(400);
  });

  test('blocked sessionStorage costs a reload’s position and nothing else', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() {
          throw new Error('blocked');
        },
      });
    });
    await open(page, '/workbench');
    await scrollTo(page, 300);
    await go(page, '/timeline');
    await page.goBack();
    await expect.poll(() => scrollY(page)).toBe(300);
  });
});

test.describe('history steps', () => {
  const steps = (page: Page) => page.evaluate(() => history.length);

  test('one step per page navigation, none for a fragment rewrite', async ({ page }) => {
    await page.goto('/timeline');
    await hydrated(page);
    const before = await steps(page);
    await go(page, '/workbench');
    expect(await steps(page)).toBe(before + 1);

    const afterTab = await steps(page);
    // What openEntry() does (entries.ts): replace the fragment on the current step through the router's own history.
    await page.evaluate(() =>
      history.replaceState(history.state, '', `${location.pathname}#some-entry`),
    );
    await page.evaluate(() => history.replaceState(history.state, '', location.pathname));
    expect(await steps(page)).toBe(afterTab);
    expect(new URL(page.url()).pathname).toBe('/workbench');
  });

  test('a fragment rewrite is quiet: no request, no page fade, no scroll, focus where it was', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __fades: string[] };
      w.__fades = [];
      document.addEventListener(
        'animationstart',
        (event) => w.__fades.push((event as AnimationEvent).animationName),
        true,
      );
    });
    await open(page, '/workbench');
    await go(page, '/timeline');
    await scrollTo(page, 200);
    await page.waitForTimeout(400); // let the page fade finish
    const fadesBefore = await page.evaluate(
      () => (window as unknown as { __fades: string[] }).__fades.length,
    );
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));

    await page.evaluate(() =>
      history.replaceState(history.state, '', `${location.pathname}#some-entry`),
    );
    await page.waitForTimeout(400);
    expect(requests).toEqual([]);
    expect(
      await page.evaluate(() => (window as unknown as { __fades: string[] }).__fades.length),
    ).toBe(fadesBefore);
    expect(await scrollY(page)).toBe(200);
    expect(await headingHasFocus(page)).toBe(true);
    await expect(page.locator('#main_content h1').first()).toHaveText(site.pages.timeline.headline);
  });

  test('Back after a fragment rewrite still returns to the page before, where it was', async ({
    page,
  }) => {
    await open(page, '/workbench');
    await scrollTo(page, 260);
    await go(page, '/timeline');
    await page.evaluate(() =>
      history.replaceState(history.state, '', `${location.pathname}#some-entry`),
    );
    await go(page, '/beyond-work');
    await page.goBack(); // the timeline, with its entry still named in the address
    expect(new URL(page.url()).hash).toBe('#some-entry');
    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === '/workbench');
    await expect.poll(() => scrollY(page)).toBe(260);
  });
});
