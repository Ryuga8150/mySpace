import { expect, tabs, test } from './support/test.ts';
import { UNKNOWN_PATHS, pages, site } from './support/site.ts';

/**
 * The frame's layout at the widths that matter (design-system §5, NFR-COMP-01): 360 px (the narrowest), 768 px
 * (the first desktop width) and 1366 px. No sideways scrolling, the side padding the scraps need, and everything
 * reachable. The 404 view is covered in its own block below.
 */

const WIDTHS = [
  { width: 360, height: 740, padding: 16 },
  { width: 767, height: 900, padding: 16 },
  { width: 768, height: 900, padding: 24 },
  { width: 1366, height: 768, padding: 24 },
] as const;

for (const { width, height, padding } of WIDTHS) {
  test.describe(`at ${width} px`, () => {
    test.use({
      viewport: { width, height },
      // Chrome logs the 404 document itself as a console error (the short-page test loads one).
      expectedConsoleErrors: [/the server responded with a status of 404/],
    });

    test('no page scrolls sideways, and the header and footer fit the window', async ({ page }) => {
      for (const entry of pages) {
        await page.goto(entry.path);
        const overflow = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
          header: document.querySelector('header')?.scrollWidth ?? 0,
          footer: document.querySelector('footer')?.scrollWidth ?? 0,
        }));
        expect(overflow.scroll, entry.path).toBeLessThanOrEqual(overflow.client);
        expect(overflow.header, entry.path).toBeLessThanOrEqual(overflow.client);
        expect(overflow.footer, entry.path).toBeLessThanOrEqual(overflow.client);
      }
    });

    test(`keeps at least ${padding} px of side padding, and clips the page wrapper sideways`, async ({
      page,
    }) => {
      await page.goto('/');
      const measured = await page.evaluate(() => {
        const read = (selector: string) => {
          const element = document.querySelector(selector) as HTMLElement;
          const computed = getComputedStyle(element);
          return {
            left: Number.parseFloat(computed.paddingLeft),
            right: Number.parseFloat(computed.paddingRight),
          };
        };
        const wrapper = document.querySelector('main')?.parentElement?.parentElement as HTMLElement;
        return {
          main: read('main'),
          header: read('header > div'),
          footer: read('footer > div'),
          clip: getComputedStyle(wrapper).overflowX,
          isolation: getComputedStyle(wrapper).isolation,
        };
      });
      for (const part of [measured.main, measured.header, measured.footer]) {
        expect(part.left).toBeGreaterThanOrEqual(padding);
        expect(part.right).toBeGreaterThanOrEqual(padding);
      }
      expect(measured.clip).toBe('clip');
      expect(measured.isolation).toBe('isolate');
    });

    test('shows the five tabs, the résumé link and the toggle, all inside the window', async ({
      page,
    }) => {
      await page.goto('/beyond-work');
      const targets = [
        ...(await tabs(page).all()),
        page.locator('header').getByRole('link', { name: /Résumé/ }),
        page.getByRole('button', { name: 'Tidy mode' }),
      ];
      for (const target of targets) {
        await expect(target).toBeVisible();
        const box = await target.boundingBox();
        expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
      }
    });

    test('the footer is at the bottom of a short page (the 404 view)', async ({ page }) => {
      await page.goto('/this-page-does-not-exist');
      const footer = page.locator('footer');
      await expect(footer).toBeVisible();
      const bottom = await footer.evaluate((element) => element.getBoundingClientRect().bottom);
      expect(bottom).toBeGreaterThanOrEqual(height - 1);
    });
  });
}

test.describe('the 404 view, styled', () => {
  test.use({ expectedConsoleErrors: [/the server responded with a status of 404/] });

  for (const path of UNKNOWN_PATHS.slice(0, 2)) {
    for (const width of [360, 1366]) {
      test(`${path} at ${width} px: its h1, intro and a link to Home and every section, no sideways scroll`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        const response = await page.goto(path);
        expect(response?.status()).toBe(404);
        await expect(page.locator('h1')).toHaveText(site.notFound.headline);
        const links = page.getByRole('list', { name: 'Where to go' }).getByRole('link');
        await expect(links).toHaveCount(5);
        for (const link of await links.all()) {
          const box = await link.boundingBox();
          expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        }
        const fits = await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        );
        expect(fits).toBe(true);
        // No tab is the current one on a page that is not a page.
        await expect(page.locator('nav[aria-label="Main"] [aria-current="page"]')).toHaveCount(0);
      });
    }
  }

  test('tidy mode: the 404 note is plain, with its links kept', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');
    await page.evaluate(() => sessionStorage.setItem('myspace:tidy', 'on'));
    await page.reload();
    const links = page.getByRole('list', { name: 'Where to go' }).getByRole('link');
    await expect(links).toHaveCount(5);
    const note = page.getByRole('list', { name: 'Where to go' }).locator('xpath=..');
    expect(await note.evaluate((element) => getComputedStyle(element).transform)).toBe('none');
  });
});
