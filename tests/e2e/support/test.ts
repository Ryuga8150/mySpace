import { test as base, expect, type Page } from '@playwright/test';

/**
 * The Playwright `test` every browser check uses. It adds three guards to every test:
 *
 * 1. No network beyond the test server. A request to `example.com` (the reserved host the sample photos
 *    point at) is answered locally with a one-pixel image; a request to any other host is blocked, and the
 *    test fails.
 * 2. No uncaught page error, no console error unless the test expects it, and no sub-resource that fails
 *    to load.
 * 3. Helpers for waiting until the page's scripts are running.
 */

/** A 1x1 transparent PNG. */
export const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/** The reserved host the sample photos use (fixtures/media/urls.ts). */
export const PHOTO_HOST = 'example.com';

export interface Guards {
  /** Every request answered locally in place of the photo host, in order. */
  photoRequests: string[];
  /** Another local test server a test started (its origin), which may be reached too. */
  allow(origin: string): void;
  /** Console errors that matched `expectedConsoleErrors` and were let through. */
  tolerated: string[];
}

export const test = base.extend<{ guards: Guards; expectedConsoleErrors: RegExp[] }>({
  expectedConsoleErrors: [[], { option: true }],

  guards: [
    async ({ context, page, baseURL, expectedConsoleErrors }, use) => {
      const origin = new URL(baseURL ?? 'http://127.0.0.1').origin;
      const allowed = new Set<string>([origin]);
      const guards: Guards = {
        photoRequests: [],
        tolerated: [],
        allow: (extra) => void allowed.add(extra),
      };
      const blocked: string[] = [];
      const problems: string[] = [];

      await context.route(
        (url) => /^https?:$/.test(url.protocol) && !allowed.has(url.origin),
        async (route) => {
          const url = new URL(route.request().url());
          if (url.hostname === PHOTO_HOST) {
            guards.photoRequests.push(url.href);
            await route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
          } else {
            blocked.push(url.href);
            await route.abort('blockedbyclient');
          }
        },
      );
      // A page that asks for a file and does not get it is broken, whatever the console says. (A document
      // that is deliberately a 404 shows up as a console error, which tests allow for through the option above.)
      page.on('response', (response) => {
        if (response.status() >= 400 && response.request().resourceType() !== 'document') {
          problems.push(`HTTP ${response.status()} for ${response.url()}`);
        }
      });
      page.on('pageerror', (error) => problems.push(`uncaught error: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() !== 'error') return;
        const text = message.text();
        if (expectedConsoleErrors.some((pattern) => pattern.test(text)))
          guards.tolerated.push(text);
        else problems.push(`console error: ${text}`);
      });

      await use(guards);

      expect(blocked, 'requests to hosts other than the test server and example.com').toEqual([]);
      expect(problems, 'errors in the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Waits until the page's scripts have taken over: the tabs have React's props, so a click is handled in-app. */
export async function hydrated(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const link = document.querySelector('nav[aria-label="Main"] a');
    return link !== null && Object.keys(link).some((key) => key.startsWith('__reactProps'));
  });
}

/** The tabs, in order. */
export const tabs = (page: Page) => page.locator('nav[aria-label="Main"] a');
