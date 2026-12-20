import type { Page } from '@playwright/test';
import { SECTION_PATHS } from '../../src/contract/published/addresses.ts';
import { expect, hydrated, test } from './support/test.ts';
import { pages, site } from './support/site.ts';

/**
 * D-142, evaluation.md §5 and §14 item 9 (blocking behaviour tests):
 *  - the tabs and the in-page links do not prefetch on view or on hover;
 *  - after Home's `load`, the four other sections are prefetched, each exactly once: through
 *    `requestIdleCallback` with `{ timeout: 2000 }` where it exists (natural idle, and the timeout firing), and
 *    through a fixed 1 s timer where it does not.
 *
 * A "data request" here is what Next's router sends for a prefetch under the static export's file naming:
 * the page's route-tree and page-segment files (`/<route>/__next._tree.txt`, `/<route>/__next.<route>.__PAGE__.txt`)
 * and a HEAD request to the route. Image requests are never prefetches and are left out.
 *
 * One more request is made, exactly once: now the frame is in, the root layout's data is bigger than Next's inlining
 * limit, so the router asks for it again, through one of the four routes: `GET /<section>/__next._index.txt`.
 * Which of the four is Next's choice, so the test does not fix it. It is not a prefetch of ours, so it is kept
 * out of the counts and checked on its own: exactly one, a GET, for one of the four, once the prefetches are done.
 */

const FOUR = ['/workbench', '/timeline', '/beyond-work', '/whats-next'];

interface Seen {
  method: string;
  path: string;
  /** Milliseconds since the page started (performance.now() scale is not available here: wall clock). */
  at: number;
}

/** Records every request that is not an image or the page's own scripts and styles. */
function recordData(page: Page): Seen[] {
  const seen: Seen[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.origin !== new URL(page.url() === 'about:blank' ? request.url() : page.url()).origin)
      return;
    const type = request.resourceType();
    if (type === 'image' || type === 'script' || type === 'stylesheet' || type === 'font') return;
    if (type === 'document' && request.method() === 'GET' && !request.isNavigationRequest()) return;
    seen.push({ method: request.method(), path: url.pathname, at: Date.now() });
  });
  return seen;
}

/** The data requests of one route (its own files and its HEAD request). */
const forRoute = (seen: Seen[], route: string) =>
  seen.filter((entry) => entry.path === route || entry.path.startsWith(`${route}/`));

const isPrefetch = (entry: Seen) => entry.path.endsWith('.txt') || entry.method === 'HEAD';

/** The router's one extra request for the root layout's data, through one of the four section routes. */
const LAYOUT_DATA = new RegExp(`^(?:${FOUR.join('|')})/__next\\._index\\.txt$`);
const isLayoutData = (entry: Seen) => LAYOUT_DATA.test(entry.path);

/** The prefetch requests without the layout-data one. (Counted while the prefetches are still arriving, so it asserts nothing.) */
const withoutLayoutData = (seen: Seen[]): Seen[] => seen.filter((entry) => !isLayoutData(entry));

/**
 * Exactly one such request, a GET, ever. Call it once the four routes' prefetches have been seen: it waits for
 * the request itself, then looks again after a moment, so a second one would still be caught.
 */
async function expectOneLayoutDataRequest(page: Page, seen: Seen[]): Promise<void> {
  await expect
    .poll(() => seen.filter(isLayoutData).length, { message: 'the root layout data is asked for' })
    .toBe(1);
  await page.waitForTimeout(500);
  const extra = seen.filter(isLayoutData);
  expect(extra, 'the root layout data is asked for exactly once').toHaveLength(1);
  expect(extra[0]?.method).toBe('GET');
}

/** The prefetch requests of the four routes, grouped by "METHOD path", with how often each was made. */
function counts(seen: Seen[]): Record<string, number> {
  const out: Record<string, number> = {};
  const inTheFour = (entry: Seen) =>
    FOUR.some((route) => entry.path === route || entry.path.startsWith(`${route}/`));
  for (const entry of withoutLayoutData(seen).filter(
    (candidate) => isPrefetch(candidate) && inTheFour(candidate),
  )) {
    const key = `${entry.method} ${entry.path}`;
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

/** What each of the four routes must have been asked for, once each. */
function expectedOnce(): Record<string, 1> {
  const out: Record<string, 1> = {};
  for (const route of FOUR) {
    const name = route.slice(1);
    out[`HEAD ${route}`] = 1;
    out[`GET ${route}/__next._tree.txt`] = 1;
    out[`GET ${route}/__next.${name}.__PAGE__.txt`] = 1;
  }
  return out;
}

/** The delay between Home's load event starting and each prefetch request starting, in ms, from Resource Timing. */
const prefetchDelays = (page: Page) =>
  page.evaluate(() => {
    const [navigation] = performance.getEntriesByType(
      'navigation',
    ) as PerformanceNavigationTiming[];
    const start = navigation?.loadEventStart ?? 0;
    return performance
      .getEntriesByType('resource')
      .filter(
        (entry) =>
          entry.name.includes('/__next.') &&
          entry.name.includes('.txt') &&
          !entry.name.includes('/__next._index.txt'),
      )
      .map((entry) => ({ name: new URL(entry.name).pathname, afterLoad: entry.startTime - start }));
  });

test.describe('no prefetch on view', () => {
  test('the section routes are the four the trigger uses, in tab order', () => {
    expect(FOUR).toEqual(
      ['workbench', 'timeline', 'beyond-work', 'whats-next'].map((id) => `/${id}`),
    );
    expect(FOUR).toEqual(
      (['workbench', 'timeline', 'beyond-work', 'whats-next'] as const).map(
        (id) => SECTION_PATHS[id],
      ),
    );
  });

  for (const entry of pages.filter((candidate) => candidate.path !== '/')) {
    test(`${entry.path}: tabs and links make no request on view, on hover or after scrolling`, async ({
      page,
    }) => {
      const seen = recordData(page);
      await page.goto(entry.path);
      await hydrated(page);
      // Well past both of Home's timers (1 s and 2 s), which only Home starts.
      await page.waitForTimeout(2500);
      expect(seen.filter(isPrefetch), 'on view').toEqual([]);

      for (const link of await page.locator('a[href^="/"]').all()) {
        await link.hover();
      }
      await page.mouse.wheel(0, 100_000);
      await page.waitForTimeout(700);
      expect(seen.filter(isPrefetch), 'on hover and scroll').toEqual([]);
    });
  }

  test('on Home, hovering every tab and link before the page has loaded prefetches nothing, and the trigger then runs once', async ({
    page,
  }) => {
    const seen = recordData(page);
    // Hold the load event back (the hero photo is slow), so there is time to hover before any timer starts.
    await page.route(site.pages.home.hero.photo.url, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.fallback();
    });
    await page.goto('/', { waitUntil: 'commit' });
    await hydrated(page);
    expect(await page.evaluate(() => document.readyState)).not.toBe('complete');
    for (const link of await page.locator('a[href^="/"]').all()) await link.hover();
    expect(await page.evaluate(() => document.readyState)).not.toBe('complete');
    expect(seen.filter(isPrefetch), 'before load').toEqual([]);

    // After the trigger, every request is one of the four routes' and each was made once.
    await expect.poll(() => Object.keys(counts(seen)).length, { timeout: 10_000 }).toBe(12);
    await page.waitForTimeout(1500);
    expect(counts(seen)).toEqual(expectedOnce());
    await expectOneLayoutDataRequest(page, seen);
    // Project and trip pages are not prefetched when their links come into view (D-142 allows it; M1 does not do it).
    expect(seen.filter((entry) => /^\/(projects|trips)\//.test(entry.path))).toEqual([]);
  });
});

test.describe("Home's prefetch trigger", () => {
  /** Opens Home with the load event held back, so "after load" is a measurable fact. */
  async function openHome(
    page: Page,
    loadDelayMs = 0,
  ): Promise<{ loadedAt: () => Promise<number> }> {
    if (loadDelayMs > 0) {
      await page.route(site.pages.home.hero.photo.url, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, loadDelayMs));
        await route.fallback();
      });
    }
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForLoadState('load');
    return { loadedAt: () => page.evaluate(() => performance.timing.loadEventStart) };
  }

  test('fires after load, with requestIdleCallback and a 2000 ms timeout, the four routes once each', async ({
    page,
  }) => {
    const seen = recordData(page);
    // Wrap the real requestIdleCallback (natural idle), recording how it was called.
    await page.addInitScript(() => {
      const real = window.requestIdleCallback.bind(window);
      const log: unknown[] = [];
      (window as unknown as Record<string, unknown>)['__idleCalls'] = log;
      window.requestIdleCallback = (callback, options) => {
        log.push({ options, readyState: document.readyState });
        return real(callback, options);
      };
    });
    await openHome(page, 1200);
    await hydrated(page);
    await expect.poll(() => Object.keys(counts(seen)).length, { timeout: 8000 }).toBe(12);
    await page.waitForTimeout(2500);
    expect(counts(seen)).toEqual(expectedOnce());
    await expectOneLayoutDataRequest(page, seen);

    const calls = (await page.evaluate(
      () => (window as unknown as Record<string, unknown>)['__idleCalls'],
    )) as { options: unknown; readyState: string }[];
    expect(calls).toHaveLength(1);
    expect(calls[0]?.options).toEqual({ timeout: 2000 });
    // The callback was requested only once the page had loaded.
    expect(calls[0]?.readyState).toBe('complete');

    // No prefetch began before the load event.
    for (const entry of await prefetchDelays(page)) {
      expect(entry.afterLoad, entry.name).toBeGreaterThanOrEqual(0);
    }
  });

  test('where the idle period never comes, the 2000 ms timeout fires the prefetches, after load', async ({
    page,
  }) => {
    const seen = recordData(page);
    // A browser that is never idle: the callback runs only when its timeout expires.
    await page.addInitScript(() => {
      const log: unknown[] = [];
      (window as unknown as Record<string, unknown>)['__idleCalls'] = log;
      window.requestIdleCallback = (callback, options) => {
        log.push(options);
        return window.setTimeout(
          () => callback({ didTimeout: true, timeRemaining: () => 0 }),
          options?.timeout ?? 0,
        );
      };
    });
    await openHome(page);
    await hydrated(page);
    await page.waitForTimeout(1500);
    expect(seen.filter(isPrefetch), 'nothing before the timeout').toEqual([]);
    await expect.poll(() => Object.keys(counts(seen)).length, { timeout: 8000 }).toBe(12);
    await page.waitForTimeout(1500);
    expect(counts(seen)).toEqual(expectedOnce());
    await expectOneLayoutDataRequest(page, seen);

    const calls = (await page.evaluate(
      () => (window as unknown as Record<string, unknown>)['__idleCalls'],
    )) as unknown[];
    expect(calls).toEqual([{ timeout: 2000 }]);
    for (const entry of await prefetchDelays(page)) {
      expect(entry.afterLoad, entry.name).toBeGreaterThanOrEqual(1900);
      expect(entry.afterLoad, entry.name).toBeLessThan(5000);
    }
  });

  test('where requestIdleCallback does not exist, a fixed 1 s timer after load fires them', async ({
    page,
  }) => {
    const seen = recordData(page);
    await page.addInitScript(() => {
      // Feature detection, not browser name: remove the function and the trigger must fall back.
      Reflect.deleteProperty(window, 'requestIdleCallback');
      Reflect.deleteProperty(window, 'cancelIdleCallback');
    });
    await openHome(page, 600);
    await hydrated(page);
    expect(await page.evaluate(() => typeof window.requestIdleCallback)).toBe('undefined');
    await expect.poll(() => Object.keys(counts(seen)).length, { timeout: 8000 }).toBe(12);
    await page.waitForTimeout(2000);
    expect(counts(seen)).toEqual(expectedOnce());
    await expectOneLayoutDataRequest(page, seen);
    const delays = await prefetchDelays(page);
    expect(delays).toHaveLength(8);
    for (const entry of delays) {
      expect(entry.afterLoad, entry.name).toBeGreaterThanOrEqual(990);
      expect(entry.afterLoad, entry.name).toBeLessThan(3500);
    }
  });

  test('does not run again when Home is opened again in the same tab', async ({ page }) => {
    const seen = recordData(page);
    await openHome(page);
    await hydrated(page);
    await expect.poll(() => Object.keys(counts(seen)).length, { timeout: 8000 }).toBe(12);
    const before = { ...counts(seen) };
    // Go to a section and back to Home, in the app.
    await page.locator('nav[aria-label="Main"] a[href="/workbench"]').click();
    await expect(page).toHaveURL((url) => url.pathname === '/workbench');
    await page.locator('nav[aria-label="Main"] a[href="/"]').click();
    await expect(page).toHaveURL((url) => url.pathname === '/');
    await page.waitForTimeout(3000);
    expect(counts(seen)).toEqual(before);
    // Still the one request for the layout data, not a second one for the second visit.
    await expectOneLayoutDataRequest(page, seen);
  });

  test('a prefetched section opens without asking for its page data again', async ({ page }) => {
    const seen = recordData(page);
    await openHome(page);
    await hydrated(page);
    await expect.poll(() => Object.keys(counts(seen)).length, { timeout: 8000 }).toBe(12);
    await page.waitForTimeout(500);
    const before = seen.length;
    for (const route of FOUR) {
      await page.locator(`nav[aria-label="Main"] a[href="${route}"]`).click();
      await expect(page).toHaveURL((url) => url.pathname === route);
    }
    expect(withoutLayoutData(seen.slice(before)).filter(isPrefetch)).toEqual([]);
    // Over the whole page's life: exactly one request for the root layout's data.
    await expectOneLayoutDataRequest(page, seen);
  });

  test('is not started by the other pages', async ({ page }) => {
    const seen = recordData(page);
    await page.goto('/timeline');
    await hydrated(page);
    await page.waitForTimeout(3000);
    expect(forRoute(seen, '/workbench').filter(isPrefetch)).toEqual([]);
    expect(seen.filter(isPrefetch)).toEqual([]);
  });
});
