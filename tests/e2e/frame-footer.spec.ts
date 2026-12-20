import type { Page } from '@playwright/test';
import { expect, hydrated, tabs, test } from './support/test.ts';
import { pages, site } from './support/site.ts';

/**
 * The footer (FR-GLB-06, FR-GLB-04) and the console note (FR-GLB-10): the contact chips, the IST clock, the
 * postmark, and the one message for developers.
 */

/** 2026-12-20 05:30:00 UTC is 11:00:00 in Kolkata. */
const FIXED = new Date('2026-12-20T05:30:00Z');
/** A minute later: the browser's clock is paused here, so the text is exactly this time and nothing else. */
const PAUSED = new Date(FIXED.getTime() + 60_000);

const clock = (page: Page) => page.locator('[data-clock]');

test.describe('the clock', () => {
  // One test per page, so a slow machine times out one page, not all nine (T5's QA saw the single loop time out once).
  for (const entry of pages) {
    test(`${entry.path}: shows Asia/Kolkata time as HH:MM:SS IST, from a fixed clock`, async ({
      page,
    }) => {
      await page.clock.install({ time: FIXED });
      await page.goto(entry.path);
      await hydrated(page);
      await expect(clock(page)).toHaveText(/^\d\d:\d\d:\d\d IST$/);
      await page.clock.pauseAt(PAUSED);
      await expect(clock(page)).toHaveText('11:01:00 IST');
    });
  }

  test('ticks once a second, on the second', async ({ page }) => {
    await page.clock.install({ time: FIXED });
    await page.goto('/');
    await hydrated(page);
    await page.clock.pauseAt(PAUSED);
    await expect(clock(page)).toHaveText('11:01:00 IST');
    await page.clock.runFor(1000);
    await expect(clock(page)).toHaveText('11:01:01 IST');
    await page.clock.runFor(2000);
    await expect(clock(page)).toHaveText('11:01:03 IST');
  });

  test('uses Kolkata time whatever the browser time zone is', async ({ browser, baseURL }) => {
    for (const timezoneId of ['America/Los_Angeles', 'Pacific/Auckland', 'UTC']) {
      const context = await browser.newContext({ baseURL, timezoneId });
      const page = await context.newPage();
      await page.clock.install({ time: FIXED });
      await page.goto('/');
      await page.waitForFunction(() => /\d\d:\d\d:\d\d IST/.test(document.body.innerText));
      await page.clock.pauseAt(PAUSED);
      await expect(clock(page), timezoneId).toHaveText('11:01:00 IST');
      await context.close();
    }
  });

  test('is not a live region: no live ancestor, no timer role, no text change announced', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    // The placeholder is hidden from assistive technology; the real time is not.
    await expect(clock(page)).not.toHaveAttribute('aria-hidden', /.*/);
    const live = await clock(page).evaluate((element) => {
      const chain: string[] = [];
      for (let node: Element | null = element; node; node = node.parentElement) {
        chain.push(
          `${node.getAttribute('aria-live') ?? ''}|${node.getAttribute('role') ?? ''}|${node.tagName}`,
        );
      }
      return chain;
    });
    for (const entry of live) {
      const [ariaLive, role] = entry.split('|');
      expect(ariaLive, entry).toBe('');
      expect(['', 'contentinfo'], entry).toContain(role);
    }
  });

  test('hydrates with no warning, and its slot never changes size', async ({ page }) => {
    const messages: string[] = [];
    page.on('console', (message) => messages.push(`${message.type()}: ${message.text()}`));
    await page.clock.install({ time: FIXED });
    await page.goto('/');
    await hydrated(page);
    await page.clock.pauseAt(PAUSED);
    await expect(clock(page)).toHaveText('11:01:00 IST');
    expect(messages.filter((text) => /hydrat|did not match|mismatch/i.test(text))).toEqual([]);

    // The placeholder the server sends and every real time take the same box: nothing shifts when the time arrives.
    const widths = await clock(page).evaluate((element) => {
      const measure = (text: string) => {
        element.textContent = text;
        const box = element.getBoundingClientRect();
        return [Math.round(box.width * 100) / 100, Math.round(box.height * 100) / 100];
      };
      return ['--:--:-- IST', '00:00:00 IST', '11:11:11 IST', '23:59:59 IST', '88:88:88 IST'].map(
        measure,
      );
    });
    for (const size of widths) expect(size).toEqual(widths[0]);
  });
});

test.describe('the footer', () => {
  test('has the four contact chips, the clock with its place, and a postmark hidden from assistive technology', async ({
    page,
  }) => {
    await page.goto('/workbench');
    const footer = page.locator('footer');
    const list = footer.getByRole('list', { name: 'Footer contact links' });
    await expect(list.getByRole('link')).toHaveCount(4);
    await expect(footer).toContainText(`Local time · ${site.site.homeLocation}`);
    const stamp = footer.locator('[aria-hidden="true"]');
    await expect(stamp).toHaveCount(1);
    await expect(stamp).toContainText(site.site.homeLocation);
    // Not a link, so the footer's links are only the four chips.
    await expect(footer.getByRole('link')).toHaveCount(4);
  });

  test('the postmark goes in tidy mode and the rest of the footer stays', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    const stamp = page.locator('footer [aria-hidden="true"]');
    await expect(stamp).toBeVisible();
    await page.getByRole('button', { name: 'Tidy mode' }).click();
    await expect(stamp).toBeHidden();
    await expect(page.locator('footer').getByRole('link')).toHaveCount(4);
    await expect(clock(page)).toBeVisible();
  });

  test('the chips have a touch target of at least 24 px', async ({ page }) => {
    await page.goto('/');
    for (const chip of await page.locator('footer').getByRole('link').all()) {
      const box = await chip.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(24);
    }
  });
});

test.describe('the console note (FR-GLB-10)', () => {
  const note = (messages: string[]) => messages.filter((text) => /developer/i.test(text));

  test('is logged once per page load, and not again after in-app navigation', async ({ page }) => {
    const messages: string[] = [];
    page.on('console', (message) => {
      if (message.type() !== 'error') messages.push(message.text());
    });
    await page.goto('/');
    await hydrated(page);
    await expect.poll(() => note(messages).length).toBe(1);
    await tabs(page).nth(1).click();
    await expect(page).toHaveURL((url) => url.pathname === '/workbench');
    await tabs(page).nth(2).click();
    await expect(page).toHaveURL((url) => url.pathname === '/timeline');
    expect(note(messages)).toHaveLength(1);
    // A fresh page load prints it again, once.
    await page.reload();
    await hydrated(page);
    await expect.poll(() => note(messages).length).toBe(2);
  });

  test('holds only public links from the site data, no phone number and nothing else personal', async ({
    page,
  }) => {
    const messages: string[] = [];
    page.on('console', (message) => messages.push(message.text()));
    await page.goto('/');
    await hydrated(page);
    await expect.poll(() => note(messages).length).toBe(1);
    const text = note(messages)[0] ?? '';
    const urls = text.match(/https?:\/\/\S+/g) ?? [];
    const allowed = Object.values(site.site.contact).filter((url) => url.startsWith('https:'));
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(allowed).toContain(url);
    expect(text).not.toContain(site.site.contact.email);
    expect(text).not.toMatch(/\d{5,}/);
    expect(text).not.toMatch(/tel:|\+\d/);
    expect(text.length).toBeLessThan(300);
  });

  test('is never in the page the server sends', async ({ request }) => {
    for (const path of ['/', '/workbench']) {
      const body = await (await request.get(path)).text();
      // The text is in the browser bundle only: the HTML holds the links as page data, never the message.
      expect(body).not.toMatch(/Hello, fellow developer/);
    }
  });
});

test.describe('the build banner', () => {
  test('sits inside a named landmark region on every page', async ({ page }) => {
    test.skip(!site.build.sampleData, 'only a build from fixtures has a banner');
    for (const entry of pages) {
      await page.goto(entry.path);
      const banner = page.locator('[data-banner="sample-data"]');
      await expect(banner).toBeVisible();
      const region = page.getByRole('region', { name: 'Build notice' });
      await expect(region.locator('[data-banner="sample-data"]')).toHaveCount(1);
    }
  });
});
