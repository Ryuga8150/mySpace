import type { Page } from '@playwright/test';
import { expect, hydrated, tabs, test } from './support/test.ts';
import { anchoredTimelineRows, headingOf, pages, sectionPages, site } from './support/site.ts';

/**
 * D-062 / FR-GLB-11, evaluation.md §14 items 7 and 9: tab navigation keeps the layout (no reload) and adds one
 * history step; back and forward restore the page; fragment addresses open the page at the anchor.
 * Browser behaviour only: the metadata that navigation updates is checked in metadata.spec.ts.
 */

const byPath = (path: string) => {
  const found = pages.find((entry) => entry.path === path);
  if (!found) throw new Error(`no page ${path}`);
  return found;
};

/** Marks the document, so a reload or a new document shows up as a missing mark. */
async function mark(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, unknown>;
    w['__alive'] = true;
    w['__header'] = document.querySelector('header');
    w['__footer'] = document.querySelector('footer');
  });
}

/** True while this is still the same document, with the same header and footer elements (the layout was kept). */
const sameLayout = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as Record<string, unknown>;
    return (
      w['__alive'] === true &&
      w['__header'] === document.querySelector('header') &&
      w['__footer'] === document.querySelector('footer') &&
      document.querySelector('header') !== null
    );
  });

const steps = (page: Page) => page.evaluate(() => history.length);

async function expectOn(page: Page, path: string) {
  await expect(page).toHaveURL((url) => url.pathname === path);
  await expect(page.locator('h1')).toHaveText(headingOf(byPath(path)));
}

test.describe('tabs', () => {
  test('there are five tabs on every page, and the current one is marked', async ({ page }) => {
    for (const entry of pages) {
      await page.goto(entry.path);
      await expect(tabs(page)).toHaveCount(5);
      await expect(tabs(page)).toHaveText([
        'Home',
        'Workbench',
        'Timeline',
        'Beyond Work',
        "What's Next",
      ]);
      const current = await tabs(page).evaluateAll((links) =>
        links
          .filter((link) => link.getAttribute('aria-current') === 'page')
          .map((link) => link.getAttribute('href')),
      );
      // Project pages belong to the Workbench tab and trip pages to Beyond Work.
      const expected =
        entry.kind === 'project'
          ? '/workbench'
          : entry.kind === 'trip'
            ? '/beyond-work'
            : entry.path;
      expect(current, entry.path).toEqual([expected]);
    }
  });

  test('clicking each tab keeps the layout, shows the page and adds exactly one history step', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    await mark(page);
    let before = await steps(page);

    const order = ['/workbench', '/timeline', '/beyond-work', '/whats-next', '/'];
    for (const path of order) {
      await tabs(page)
        .and(page.locator(`[href="${path}"]`))
        .click();
      await expectOn(page, path);
      expect(await sameLayout(page), `layout kept on ${path}`).toBe(true);
      const now = await steps(page);
      expect(now - before, `history steps added by ${path}`).toBe(1);
      before = now;
      await expect(page.locator('nav[aria-label="Main"] [aria-current="page"]')).toHaveAttribute(
        'href',
        path,
      );
    }
  });

  test('every tab is a plain link to its own address, so it works without a click handler', async ({
    page,
  }) => {
    await page.goto('/');
    const hrefs = await tabs(page).evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    );
    expect(hrefs).toEqual(sectionPages.map((entry) => entry.path));
  });

  test('a project page opened from the Workbench keeps the layout, and its tab stays current', async ({
    page,
  }) => {
    const project = site.projects[0]!;
    await page.goto('/workbench');
    await hydrated(page);
    await mark(page);
    const before = await steps(page);
    await page.locator(`main a[href="${project.meta.path}"]`).first().click();
    await expectOn(page, project.meta.path);
    expect(await sameLayout(page)).toBe(true);
    expect((await steps(page)) - before).toBe(1);
    await expect(page.locator('nav[aria-label="Main"] [aria-current="page"]')).toHaveAttribute(
      'href',
      '/workbench',
    );
  });
});

test.describe('back and forward', () => {
  test('restore each page in turn, without reloading', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    await mark(page);
    const path = ['/', '/workbench', '/timeline', '/beyond-work'];
    for (const next of path.slice(1)) {
      await tabs(page)
        .and(page.locator(`[href="${next}"]`))
        .click();
      await expectOn(page, next);
    }

    for (const back of [...path].reverse().slice(1)) {
      await page.goBack();
      await expectOn(page, back);
      expect(await sameLayout(page), `layout kept going back to ${back}`).toBe(true);
      await expect(page.locator('nav[aria-label="Main"] [aria-current="page"]')).toHaveAttribute(
        'href',
        back,
      );
    }
    for (const forward of path.slice(1)) {
      await page.goForward();
      await expectOn(page, forward);
      expect(await sameLayout(page), `layout kept going forward to ${forward}`).toBe(true);
    }
  });

  test('restore the fragment too', async ({ page }) => {
    const target = anchoredTimelineRows[0]!;
    await page.goto('/');
    await hydrated(page);
    await mark(page);
    await tabs(page).and(page.locator('[href="/timeline"]')).click();
    await expectOn(page, '/timeline');
    await page.goto(`/timeline#${target.anchor}`);
    await page.goBack();
    await page.goForward();
    expect(new URL(page.url()).hash).toBe(`#${target.anchor}`);
  });
});

test.describe('fragment addresses', () => {
  /** A few anchored entries, with the page each one lives on. */
  const anchored = [
    ...anchoredTimelineRows.slice(0, 3).map((row) => ({ path: '/timeline', id: row.anchor })),
    ...site.pages['whats-next'].tickets
      .slice(0, 2)
      .map((ticket) => ({ path: '/whats-next', id: ticket.anchor })),
    ...site.projects.flatMap((project) =>
      project.buildLog.slice(0, 1).map((log) => ({ path: project.meta.path, id: log.anchor })),
    ),
  ];

  test('there are anchored entries to test', () => {
    expect(anchored.length).toBeGreaterThanOrEqual(5);
  });

  for (const { path, id } of anchored) {
    test(`${path}#${id} opens the page at the anchor`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 500 });
      const response = await page.goto(`${path}#${id}`);
      expect(response?.status()).toBe(200);
      // The browser resolved the fragment to this element ...
      await expect(page.locator(':target')).toHaveAttribute('id', id);
      // ... and brought it into view.
      await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
      await expect(page.locator('h1')).toBeVisible();
    });
  }

  test('opening an in-page link with a fragment keeps the layout, adds one step and lands on the anchor', async ({
    page,
  }) => {
    const link = page.locator('main a[href^="/timeline#"]').first();
    await page.setViewportSize({ width: 390, height: 500 });
    await page.goto('/');
    await hydrated(page);
    await mark(page);
    const before = await steps(page);
    const href = await link.getAttribute('href');
    expect(href).toBeTruthy();
    const id = new URL(href!, 'http://x').hash.slice(1);
    await link.click();
    await expect(page).toHaveURL((url) => url.pathname === '/timeline' && url.hash === `#${id}`);
    // Client-side navigation uses the History API, which does not set `:target`; the router scrolls instead.
    await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
    expect(await sameLayout(page)).toBe(true);
    expect((await steps(page)) - before).toBe(1);
  });

  test('an unknown fragment still opens the page', async ({ page }) => {
    const response = await page.goto('/timeline#no-such-entry');
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText(site.pages.timeline.headline);
  });
});
