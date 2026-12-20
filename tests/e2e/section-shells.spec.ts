import type { Page } from '@playwright/test';
import { expect, hydrated, tabs, test } from './support/test.ts';
import { fullTitle, headingOf, pages, sectionPages, site } from './support/site.ts';
import {
  announcements,
  headingHasFocus,
  liveRegion,
  recordAnnouncements,
} from './support/navigation.ts';

/**
 * What M2 adds across every page, on the real pages (M2 T7): the styled section header and the settling wrapper
 * of each section view; tidy mode and reduced motion on every page; and a walk through every section with focus
 * and announcements. The details of each behaviour have their own specs (settling, page-fade, navigation-*,
 * frame-*); this file only checks that the real pages are wired to them.
 *
 * The pages have no scraps yet (M3 adds them), so what a scrap would do is proved on the fixture harness
 * (settling.spec.ts) and here only the page-wide rules are checked: nothing marked as a scrap is left visible in
 * tidy mode, and nothing animates under reduced motion.
 */

/** The played-record key each kind of page uses (one per section, one for every project page, one for every trip page). */
const KEY = (entry: (typeof pages)[number]): string => {
  if (entry.kind === 'section') return `settle:${entry.id}`;
  return `settle:${entry.kind}`;
};

const tidyOn = (page: Page) =>
  page.addInitScript(() => sessionStorage.setItem('myspace:tidy', 'on'));

/** The text a visitor can read in <main>, with whitespace made uniform. */
const mainText = (page: Page) =>
  page
    .locator('main')
    .evaluate((element) => (element as HTMLElement).innerText.replace(/\s+/g, ' '));

/** The tags of the elements on the page that are set in the handwriting face. */
const handwritingOn = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((el) => /Caveat/i.test(getComputedStyle(el).fontFamily))
      .map((el) => el.tagName.toLowerCase()),
  );

test.describe('every page has the styled header and one settling wrapper', () => {
  for (const entry of pages) {
    test(`${entry.path}: one h1 in the editorial face, its intro, one wrapper with key ${KEY(entry)}`, async ({
      page,
    }) => {
      // The console and request guards of ./support/test.ts fail this on any hydration or head warning.
      await page.goto(entry.path);
      await hydrated(page);

      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(headingOf(entry));
      // The header is the first thing in the wrapper, and the wrapper is the page's own content.
      const wrapper = page.locator('main [data-settle-key]');
      await expect(wrapper).toHaveCount(1);
      await expect(wrapper).toHaveAttribute('data-settle-key', KEY(entry));
      expect(
        await wrapper.evaluate((el) => el.firstElementChild?.querySelector('h1') !== null),
      ).toBe(true);
      // The editorial face, not the body face, and one banner landmark (the frame's), none from the section header.
      const family = await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily);
      expect(family).toMatch(/Instrument Serif|serif/i);
      await expect(page.locator('header, [role="banner"]')).toHaveCount(1);

      if (entry.kind === 'section') {
        const intro = page.locator('main [data-settle-key] > :first-child > p').first();
        await expect(intro).toHaveText(site.pages[entry.id as keyof typeof site.pages].intro);
      }
    });
  }

  test('visiting every page records exactly its section keys as played, each once', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    for (const entry of pages.filter((candidate) => candidate.path !== '/')) {
      await page.goto(entry.path);
      await hydrated(page);
    }
    // Nothing has scraps, so a section "plays" the moment it is on screen: its key is then in the record.
    await expect
      .poll(() =>
        page.evaluate(
          () => JSON.parse(sessionStorage.getItem('myspace:played') ?? '[]') as string[],
        ),
      )
      .toContain(KEY(pages.find((entry) => entry.kind === 'trip')!));
    const record = await page.evaluate(
      () => JSON.parse(sessionStorage.getItem('myspace:played') ?? '[]') as string[],
    );
    expect(new Set(record).size).toBe(record.length);
    for (const key of record) expect(key).toMatch(/^settle:[A-Za-z0-9_-]{1,40}$/);
    expect(record.every((key) => new Set(pages.map(KEY)).has(key))).toBe(true);
  });
});

test.describe('tidy mode, on every page', () => {
  // The 404 view is checked too, and Chrome logs its own 404 document as a console error.
  test.use({ expectedConsoleErrors: [/the server responded with a status of 404/] });

  for (const entry of [...pages, { path: '/this-page-does-not-exist', kind: '404' as const }]) {
    test(`${entry.path}: no scrap shows, no handwriting, and the record content is the same`, async ({
      page,
    }) => {
      // Normal mode first: the text a visitor reads.
      await page.goto(entry.path);
      await hydrated(page);
      const normalText = await mainText(page);
      // (The check below means something only if there is handwriting to replace: the frame always has some.)
      expect(await handwritingOn(page)).not.toEqual([]);

      // Then the same page in a tab with tidy mode on, from the first paint.
      const tidy = await page.context().newPage();
      await tidy.addInitScript(() => sessionStorage.setItem('myspace:tidy', 'on'));
      await tidy.goto(entry.path);
      await hydrated(tidy);
      await expect(tidy.locator('html')).toHaveAttribute('data-tidy', 'on');

      // Scraps are hidden (none exist yet on most pages; when M3 adds them this holds them to it).
      const visibleScraps = await tidy
        .locator('[data-scrap]')
        .evaluateAll(
          (scraps) => scraps.filter((el) => getComputedStyle(el).display !== 'none').length,
        );
      expect(visibleScraps).toBe(0);
      // Handwriting falls back to the body font everywhere on the page, frame included.
      expect(await handwritingOn(tidy)).toEqual([]);
      // The headline keeps the editorial face (tidy mode changes the handwriting, not the headline).
      const family = await tidy.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily);
      expect(family).toMatch(/Instrument Serif|serif/i);
      // Record content is kept: every word is still there.
      expect(await mainText(tidy)).toBe(normalText);
      await expect(tidy.locator('h1')).toHaveCount(1);
      await tidy.close();
    });
  }
});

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

test.describe('reduced motion, on every page', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const entry of pages) {
    test(`${entry.path}: nothing animates and everything is in its final state`, async ({
      page,
    }) => {
      await page.goto(entry.path);
      await hydrated(page);
      await page.waitForTimeout(300);
      const running = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((animation) => animation.playState === 'running')
          .map((animation) => (animation as CSSAnimation).animationName ?? animation.id),
      );
      expect(running).toEqual([]);
      // Every settling wrapper has finished (nothing is held back), and no scrap is left faded.
      expect(
        await page
          .locator('[data-settle]')
          .evaluateAll((els) => els.map((el) => el.getAttribute('data-settle'))),
      ).toEqual(['done']);
      const faded = await page
        .locator('[data-scrap]')
        .evaluateAll(
          (els) => els.filter((el) => Number(getComputedStyle(el).opacity) === 0).length,
        );
      expect(faded).toBe(0);
      // And, as the settling spec proves on the harness, nothing was recorded as played.
      expect(await page.evaluate(() => sessionStorage.getItem('myspace:played'))).toBeNull();
    });
  }
});

test.describe('walking through the sections', () => {
  const FIVE = sectionPages.map((entry) => entry.path);

  for (const mode of ['normal', 'tidy'] as const) {
    test(`${mode} mode: every tab puts focus on the new h1 and announces its title once`, async ({
      page,
    }) => {
      if (mode === 'tidy') await tidyOn(page);
      await recordAnnouncements(page);
      await page.goto('/');
      await hydrated(page);

      // Forward through every section, then back the way it came (so each is entered from a different page), then Home.
      const route = [...FIVE.slice(1), ...FIVE.slice(1, -1).reverse(), '/'];
      const expected: string[] = [];
      for (const path of route) {
        await tabs(page)
          .and(page.locator(`[href="${path}"]`))
          .click();
        const target = pages.find((entry) => entry.path === path)!;
        expected.push(fullTitle(target.meta.title));
        await expect(liveRegion(page)).toHaveText(fullTitle(target.meta.title));
        await expect.poll(() => headingHasFocus(page), { message: `focus on ${path}` }).toBe(true);
        await expect(page.locator('#main_content h1')).toHaveText(headingOf(target));
        await expect(page.locator('#main_content [data-settle-key]')).toHaveAttribute(
          'data-settle-key',
          KEY(target),
        );
      }
      await page.waitForTimeout(500);
      expect(await announcements(page)).toEqual(expected);
    });
  }
});
