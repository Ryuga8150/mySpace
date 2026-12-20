import type { Page } from '@playwright/test';
import { expect, test } from './support/test.ts';
import { startHarness, type Harness } from './harness/server.ts';

/**
 * Anchored entries and the announcements (D-062, FR-GLB-11, modules.md §8), with the real Navigation modules on
 * the fixture page of ./harness/entries-page.tsx: M3 builds the expanding components, so this is how the
 * interface they will use is tested. (The app's own pages have no call to `openEntry`.)
 *
 * What it proves: opening or closing an entry changes only the fragment, adds no history step, keeps the
 * address's path and query, and keeps the router's history state; *entry opened* is sent for an open and for
 * nothing else; Back and Forward and a plain `#link` bring back the right entry; a fragment on first load opens
 * and focuses it, and one that names nothing breaks nothing; the page-arrival step sends *page viewed* with the
 * canonical address and announces the title; and a broken or absent listener changes nothing.
 */

test.describe.configure({ timeout: 90_000 });

let harness: Harness;
test.beforeAll(async () => {
  harness = await startHarness();
});
test.afterAll(async () => {
  await harness.close();
});
test.beforeEach(({ guards }) => {
  guards.allow(harness.origin);
});

const PATH = '/entries?kept=yes';

async function load(page: Page, path = PATH): Promise<void> {
  await page.goto(`${harness.origin}${path}`);
  await page.waitForSelector('html[data-harness-hydrated]');
  // The hook's first client render matches the server's; it catches up to the address right after.
  await page.waitForFunction(() => document.querySelector('#open-entry') !== null);
}

/** What the page load itself announces: *page viewed* for the harness page, once. */
const LOAD_VIEW = { pageViewed: { address: 'https://harness.test/entries' } };

const events = (page: Page) =>
  page.evaluate(() => (window as unknown as { __events: unknown[] }).__events);
const openEntryText = (page: Page) => page.locator('#open-entry').innerText();
const steps = (page: Page) => page.evaluate(() => history.length);
const where = (page: Page) =>
  page.evaluate(() => ({ path: location.pathname, search: location.search, hash: location.hash }));

test.describe('opening and closing', () => {
  test('changes only the fragment, adds no history step and keeps the path and query', async ({
    page,
  }) => {
    await load(page);
    expect(await openEntryText(page)).toBe('none');
    const before = await steps(page);

    await page.locator('#open-a').click();
    await expect(page.locator('#open-entry')).toHaveText('entry-a');
    expect(await where(page)).toEqual({ path: '/entries', search: '?kept=yes', hash: '#entry-a' });
    expect(await steps(page)).toBe(before);

    await page.locator('#open-b').click();
    await expect(page.locator('#open-entry')).toHaveText('entry-b');
    expect((await where(page)).hash).toBe('#entry-b');
    expect(await steps(page)).toBe(before);

    await page.locator('#close').click();
    await expect(page.locator('#open-entry')).toHaveText('none');
    // No dangling "#": the address is the page's own address again.
    expect(page.url()).toBe(`${harness.origin}${PATH}`);
    expect(await steps(page)).toBe(before);
  });

  test('does not scroll, and keeps whatever state the history entry already had', async ({
    page,
  }) => {
    await load(page);
    await page.evaluate(() => {
      history.replaceState({ __NA: true, kept: 'router state' }, '');
      window.scrollTo(0, 700);
    });
    await page.locator('#open-a').evaluate((el) => (el as HTMLElement).click());
    await expect(page.locator('#open-entry')).toHaveText('entry-a');
    expect(await page.evaluate(() => Math.round(scrollY))).toBe(700);
    const state = await page.evaluate(() => history.state as Record<string, unknown>);
    expect(state['kept']).toBe('router state');
    expect(state['__NA']).toBe(true);
  });

  test('an ID with spaces and symbols round-trips through the fragment', async ({ page }) => {
    await load(page);
    await page.locator('#open-odd').click();
    await expect(page.locator('#open-entry')).toHaveText('entry with space/&?');
    expect((await where(page)).hash).toBe('#entry%20with%20space%2F%26%3F');
    await load(page, '/entries#entry%20with%20space%2F%26%3F');
    await expect(page.locator('#open-entry')).toHaveText('entry with space/&?');
  });

  test('Back and Forward restore the entry each step had open', async ({ page }) => {
    await load(page);
    await page.locator('#open-a').click(); // step 1 (the page itself), now with A open
    await page.locator('#link-b').click(); // a plain link: a new step, B open
    await expect(page.locator('#open-entry')).toHaveText('entry-b');
    expect(await steps(page)).toBeGreaterThan(1);

    await page.goBack();
    await expect(page.locator('#open-entry')).toHaveText('entry-a');
    await page.goForward();
    await expect(page.locator('#open-entry')).toHaveText('entry-b');
  });
});

test.describe('the announcements', () => {
  test('entry opened: once per open, with the entry and its page, and never for a close or a repeat', async ({
    page,
  }) => {
    await load(page);
    await page.locator('#open-a').click();
    await page.locator('#open-a').click(); // already open: nothing
    await page.locator('#open-b').click();
    await page.locator('#close').click();
    await page.locator('#close').click(); // already closed: nothing
    expect(await events(page)).toEqual([
      LOAD_VIEW,
      { entryOpened: { entryId: 'entry-a', page: 'https://harness.test/entries' } },
      { entryOpened: { entryId: 'entry-b', page: 'https://harness.test/entries' } },
    ]);
  });

  test('a plain #link, Back and a first-load fragment are not "entry opened": only an in-place open is', async ({
    page,
  }) => {
    await load(page, '/entries#entry-a');
    await page.locator('#link-b').click();
    await page.goBack();
    expect(await events(page)).toEqual([LOAD_VIEW]);
  });

  test('page viewed: once for the page loaded (not twice in strict mode), then one per page, Home as the bare origin', async ({
    page,
  }) => {
    await load(page);
    await page.waitForTimeout(300);
    expect(await events(page)).toEqual([LOAD_VIEW]);
    await page.evaluate(() => {
      const w = window as unknown as { __arrive: (path: string, title?: string) => void };
      w.__arrive('/workbench', 'Workbench · Site');
      w.__arrive('/projects/plura/', 'Plura · Site'); // a host's trailing slash does not change the address
      w.__arrive('/', 'Home · Site');
    });
    expect(await events(page)).toEqual([
      LOAD_VIEW,
      { pageViewed: { address: 'https://harness.test/workbench' } },
      { pageViewed: { address: 'https://harness.test/projects/plura' } },
      { pageViewed: { address: 'https://harness.test' } },
    ]);
  });

  test('page viewed is sent only for a page that has a canonical address: the 404 sends nothing, on load or on arrival', async ({
    page,
  }) => {
    type Arrive = (path: string, title?: string, canonical?: string, delayMs?: number) => void;
    // A 404 loaded directly (no canonical link, an address the visitor made up).
    await load(page, '/entries?nocanonical');
    await page.waitForTimeout(700);
    expect(await events(page)).toEqual([]);

    // A 404 reached in the app: the router leaves the last page's link or removes it; neither is the new address.
    await page.evaluate(() => {
      const w = window as unknown as { __arrive: Arrive };
      w.__arrive('/does-not-exist', 'Not found · Site', 'none');
      w.__arrive('/also-made-up', 'Not found · Site', 'keep');
    });
    await page.waitForTimeout(700);
    expect(await events(page)).toEqual([]);

    // A real page still sends its own canonical address, once, even when the router writes the link late.
    await page.evaluate(() => {
      const w = window as unknown as { __arrive: Arrive };
      w.__arrive('/workbench', 'Workbench · Site', 'set', 150);
    });
    await expect
      .poll(() => events(page))
      .toEqual([{ pageViewed: { address: 'https://harness.test/workbench' } }]);
    await page.waitForTimeout(700);
    expect(await events(page)).toHaveLength(1);

    // The last page's link left in place is not the next page's address.
    await page.evaluate(() => {
      const w = window as unknown as { __arrive: Arrive };
      w.__arrive('/ghost', 'Ghost · Site', 'keep');
    });
    await page.waitForTimeout(700);
    expect(await events(page)).toHaveLength(1);
  });

  test('a throwing listener never reaches the visitor or the other listeners, and none at all is fine', async ({
    page,
  }) => {
    await load(page);
    await page.evaluate(() =>
      (window as unknown as { __listen: (kind: string) => void }).__listen('throwing'),
    );
    await page.evaluate(() =>
      (window as unknown as { __listen: (kind: string) => void }).__listen('good'),
    );
    await page.locator('#open-a').click();
    await expect(page.locator('#open-entry')).toHaveText('entry-a');
    const heard = await events(page);
    // The harness's own recorder and the good one both heard it (the load's page viewed came before they started).
    expect(heard).toHaveLength(3);
    expect(heard).toContainEqual({
      second: { entryId: 'entry-a', page: 'https://harness.test/entries' },
    });
  });

  test('removing a listener stops it, and the page still works with none left', async ({
    page,
  }) => {
    await load(page);
    const stopped = await page.evaluate(() => {
      const w = window as unknown as {
        __listen: (kind: string) => () => void;
        __events: unknown[];
      };
      const stop = w.__listen('good');
      stop();
      return w.__events.length;
    });
    await page.locator('#open-a').click();
    expect(await events(page)).toHaveLength(stopped + 1); // only the harness's own recorder heard it
  });
});

test.describe('a fragment on the first load', () => {
  test('opens the entry, focuses it, and brings it into view', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await load(page, '/entries#entry-b');
    await expect(page.locator('#open-entry')).toHaveText('entry-b');
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('entry-b');
    await expect(page.locator('#entry-b')).toBeInViewport();
    expect(await events(page)).toEqual([LOAD_VIEW]); // the load's page viewed, and no entry opened
  });

  test('one that names nothing opens the page and opens nothing else', async ({ page }) => {
    const response = await page.goto(`${harness.origin}/entries#no-such-entry`);
    expect(response?.status()).toBe(200);
    await page.waitForSelector('html[data-harness-hydrated]');
    await expect(page.locator('h1')).toHaveText('Entries harness');
    // The address says "no-such-entry"; no component has that ID, so none opens. Focus stays where it was.
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });
});

test.describe('arriving on a page', () => {
  test('moves focus to the <h1> and announces the new title once, when the title is already there', async ({
    page,
  }) => {
    await load(page);
    await page.evaluate(() => {
      const w = window as unknown as { __arrive: (path: string, title?: string) => void };
      w.__arrive('/workbench', 'Workbench · Site');
    });
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('H1');
    await expect(page.locator('h1')).toHaveAttribute('tabindex', '-1');
    expect(
      await page.evaluate(() => (window as unknown as { __messages: string[] }).__messages),
    ).toEqual(['Workbench · Site']);
  });

  test('a fragment whose element cannot take focus (collapsed) falls back to the heading', async ({
    page,
  }) => {
    await load(page, '/entries#entry-hidden');
    // On the first load nothing can be focused, and nothing is broken by that.
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await page.evaluate(() => {
      const w = window as unknown as { __arrive: (path: string, title?: string) => void };
      w.__arrive('/workbench', 'Workbench · Site');
    });
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('H1');
    await expect(page.locator('#entry-hidden')).not.toHaveAttribute('tabindex', /.*/);
  });

  test('waits for a title that the router writes a moment later, and then says it once', async ({
    page,
  }) => {
    await load(page);
    await page.evaluate(() => {
      const w = window as unknown as { __arrive: (path: string, title?: string) => void };
      w.__arrive('/workbench', 'Workbench · Site'); // the last page's title is now "Workbench · Site"
      document.title = '';
      w.__arrive('/timeline'); // the new title has not been written yet
      setTimeout(() => {
        document.title = 'Timeline · Site';
      }, 120);
    });
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __messages: string[] }).__messages))
      .toEqual(['Workbench · Site', 'Timeline · Site']);
  });

  test('says the heading’s text when the router never writes a title', async ({ page }) => {
    await load(page);
    await page.evaluate(() => {
      document.title = '';
      (window as unknown as { __arrive: (path: string) => void }).__arrive('/anywhere');
    });
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __messages: string[] }).__messages))
      .toEqual(['Entries harness']);
  });
});
