import type { Page } from '@playwright/test';

/**
 * Helpers for the Navigation browser tests (T6): where focus is, what the polite live region said, and the
 * page's scroll position.
 */

/** What has focus now, described so a failure message says something. */
export const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (el === null || el === document.body)
      return { tag: 'body', id: '', text: '', inMain: false };
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id,
      text: (el.textContent ?? '').trim().slice(0, 80),
      inMain: document.getElementById('main_content')?.contains(el) ?? false,
    };
  });

/** True when focus is on the page's `<h1>`. */
export const headingHasFocus = (page: Page) =>
  page.evaluate(() => {
    const heading = document.querySelector('#main_content h1');
    return heading !== null && document.activeElement === heading;
  });

/** The polite live region Navigation renders (there must be exactly one). */
export const liveRegion = (page: Page) => page.locator('[role="status"][aria-live="polite"]');

/**
 * Starts recording what the live region says: every time its text becomes something, from before any script of
 * the page runs. Read it with `announcements(page)`.
 */
export async function recordAnnouncements(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __said: string[] };
    w.__said = [];
    new MutationObserver((records) => {
      for (const record of records) {
        const region = (
          record.target instanceof Element ? record.target : record.target.parentElement
        )?.closest('[role="status"][aria-live="polite"]');
        const text = region?.textContent?.trim() ?? '';
        if (region !== null && region !== undefined && text !== '') w.__said.push(text);
      }
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });
}

export const announcements = (page: Page) =>
  page.evaluate(() => (window as unknown as { __said: string[] }).__said);

/** The vertical scroll position, rounded. */
export const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** How far the page can scroll. */
export const scrollRange = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);

/** Scrolls without smooth behaviour and waits for the position to be reported. */
export async function scrollTo(page: Page, y: number): Promise<void> {
  await page.evaluate((top) => window.scrollTo({ top, left: 0, behavior: 'instant' }), y);
  await page.waitForFunction((top) => Math.abs(window.scrollY - top) <= 1, y);
}

/**
 * Clicks a link without scrolling it into view first (a real click would scroll the page up to the link, and
 * these tests are about where the page is left).
 */
export const clickWithoutScrolling = (page: Page, selector: string) =>
  page.evaluate((query) => {
    const link = document.querySelector<HTMLElement>(query);
    if (link === null) throw new Error(`no element for ${query}`);
    link.click();
  }, selector);

/**
 * Starts recording every value the live region takes, empty ones included, from before any script of the page
 * runs. Read it with `regionValues(page)`.
 */
export async function recordRegionValues(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __values: string[] };
    w.__values = [];
    new MutationObserver((records) => {
      for (const record of records) {
        const node = record.target instanceof Element ? record.target : record.target.parentElement;
        const region = node?.closest('[role="status"][aria-live="polite"]');
        if (region !== null && region !== undefined) w.__values.push(region.textContent ?? '');
      }
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });
}

export const regionValues = (page: Page) =>
  page.evaluate(() => (window as unknown as { __values: string[] }).__values);
