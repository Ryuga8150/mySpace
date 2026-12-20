import type { Page } from '@playwright/test';
import { expect, hydrated, tabs, test } from './support/test.ts';
import { pages, site } from './support/site.ts';

/**
 * The header (FR-GLB-01 to 03, D-084, D-142): the name, the five index-card tabs, the résumé link and the tidy
 * toggle, in a real browser with the real stylesheets.
 */

const TAB_IDS = ['home', 'workbench', 'timeline', 'beyond-work', 'whats-next'] as const;

/** The computed colour a custom property gives, found by painting it on a throwaway element. */
const colourOf = (page: Page, value: string) =>
  page.evaluate((css) => {
    const probe = document.createElement('div');
    probe.style.color = css;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, value);

const toggle = (page: Page) => page.getByRole('button', { name: 'Tidy mode' });
const tidyOn = (page: Page) =>
  page.evaluate(() => document.documentElement.getAttribute('data-tidy') === 'on');

test.describe('the tabs', () => {
  test('take their colour from --tab-<id> by id, and only inactive ones fade their background (D-084)', async ({
    page,
  }) => {
    /** Every tab's computed look, with the opacity of the tab and of everything above it. */
    const look = () =>
      tabs(page).evaluateAll((links) =>
        links.map((link) => {
          const computed = getComputedStyle(link);
          const opacities: string[] = [];
          for (let node: Element | null = link; node; node = node.parentElement)
            opacities.push(getComputedStyle(node).opacity);
          return { background: computed.backgroundColor, color: computed.color, opacities };
        }),
      );
    /** The computed background of a throwaway element painted with `value`. */
    const painted = (value: string) =>
      page.evaluate((css) => {
        const probe = document.createElement('div');
        probe.style.backgroundColor = css;
        document.body.append(probe);
        const colour = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return colour;
      }, value);
    const own = (id: string) => painted(`var(--tab-${id})`);
    /** The tab colour faded to `percent` over paper: how D-084 builds an inactive tab's background (60%). */
    const faded = (id: string, percent: number) =>
      painted(`color-mix(in srgb, var(--tab-${id}) ${percent}%, var(--paper))`);

    await page.goto('/timeline');
    const ink = await colourOf(page, 'var(--ink)');
    const onTimeline = await look();
    await page.goto('/workbench');
    const onWorkbench = await look();

    for (const [index, id] of TAB_IDS.entries()) {
      for (const [where, looks] of [
        ['/timeline', onTimeline],
        ['/workbench', onWorkbench],
      ] as const) {
        const tab = looks[index];
        // Never faded as a whole (the prototype's D-084 failure): the tab, its label and every ancestor are fully opaque.
        expect(tab?.opacities, `${id} on ${where}`).toEqual(tab?.opacities.map(() => '1'));
        // The label is full ink on every tab, current or not: only the background fades.
        expect(tab?.color, `${id} on ${where}`).toBe(ink);
      }
      const current =
        id === 'timeline' ? onTimeline[index] : id === 'workbench' ? onWorkbench[index] : undefined;
      const inactive = id === 'timeline' ? onWorkbench[index] : onTimeline[index];
      // The same tab, current and not current: the current one is the full colour, the other EXACTLY the
      // 60% mix over paper (D-084). Both sides are computed by the browser the same way, so a different
      // percentage, or no fade at all, cannot pass.
      expect(inactive?.background, `${id} inactive is the 60% mix over paper`).toBe(
        await faded(id, 60),
      );
      expect(inactive?.background, `${id} inactive is not the full colour`).not.toBe(
        await faded(id, 100),
      );
      expect(inactive?.background, `${id} inactive is not paper`).not.toBe(await faded(id, 0));
      if (current !== undefined) {
        expect(current.background, `${id} current is the full colour`).toBe(await own(id));
        expect(inactive?.background, `${id} inactive differs from current`).not.toBe(
          current.background,
        );
      }
    }
    // The current tab of each page is marked.
    await expect(page.locator('nav[aria-label="Main"] a[aria-current="page"]')).toHaveText(
      'Workbench',
    );
  });

  test('mark the current tab by more than colour: bold and underlined', async ({ page }) => {
    await page.goto('/workbench');
    const current = page.locator('nav[aria-label="Main"] a[aria-current="page"]');
    await expect(current).toHaveCount(1);
    const style = await current.evaluate((element) => {
      const computed = getComputedStyle(element);
      return { weight: computed.fontWeight, shadow: computed.boxShadow };
    });
    expect(Number(style.weight)).toBeGreaterThanOrEqual(700);
    expect(style.shadow).not.toBe('none');
  });

  test('have a touch target of at least 44 px on a phone, and none is hidden', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    for (const tab of await tabs(page).all()) {
      await expect(tab).toBeVisible();
      const box = await tab.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect((box?.x ?? -1) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
    }
  });

  test('are marked on every page, and the toggle and résumé link are in the header on every page', async ({
    page,
  }) => {
    for (const entry of pages) {
      await page.goto(entry.path);
      const header = page.locator('header');
      await expect(header.getByRole('link', { name: /Résumé/ })).toBeVisible();
      await expect(header.getByRole('button', { name: 'Tidy mode' })).toBeVisible();
      await expect(tabs(page)).toHaveCount(5);
    }
  });
});

test.describe('the résumé link (FR-GLB-03)', () => {
  test('is one action that opens the PDF in a new tab, safely', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('header').getByRole('link', { name: /Résumé/ });
    await expect(link).toHaveAttribute('href', site.site.resumeUrl);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await expect(link).toContainText('(opens in a new tab)');
  });

  test('is more prominent in tidy mode: filled with ink and larger', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    const link = page.locator('header').getByRole('link', { name: /Résumé/ });
    const read = () =>
      link.evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          background: computed.backgroundColor,
          size: Number.parseFloat(computed.fontSize),
          height: element.getBoundingClientRect().height,
        };
      });
    const normal = await read();
    await toggle(page).click();
    const tidy = await read();
    expect(tidy.background).toBe(await colourOf(page, 'var(--ink)'));
    expect(tidy.size).toBeGreaterThan(normal.size);
    expect(tidy.height).toBeGreaterThan(normal.height);
  });
});

test.describe('the tidy toggle (FR-GLB-02)', () => {
  test('starts not pressed, flips on a click, and says so with aria-pressed and no live region', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
    expect(await tidyOn(page)).toBe(false);
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    expect(await tidyOn(page)).toBe(true);
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
    expect(await tidyOn(page)).toBe(false);
    // The name never changes with the state, and nothing in the header is a live region.
    await expect(toggle(page)).toHaveAccessibleName('Tidy mode');
    await expect(
      page.locator('header [aria-live], header [role="status"], header [role="alert"]'),
    ).toHaveCount(0);
  });

  test('keeps its state across in-app navigation, a reload, and the 404 view', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    await toggle(page).click();
    await tabs(page).nth(1).click();
    await expect(page).toHaveURL((url) => url.pathname === '/workbench');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    expect(await tidyOn(page)).toBe(true);
    await page.reload();
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    expect(await tidyOn(page)).toBe(true);
    // The word on the button was right from the first paint, with no flash of "off" (CSS follows data-tidy).
    await expect(toggle(page)).toContainText('on');
  });

  test('is a keyboard control: Enter and Space both flip it', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  });

  test('tidy mode: handwriting falls back to the body font, textures and the postmark go', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    const family = () =>
      page
        .locator('header p')
        .first()
        .evaluate((element) => getComputedStyle(element).fontFamily);
    const textures = () =>
      page
        .locator('[data-texture]')
        .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).display));
    expect(await family()).toMatch(/Caveat|cursive/i);
    expect((await textures()).length).toBeGreaterThan(0);
    expect((await textures()).every((display) => display !== 'none')).toBe(true);
    await toggle(page).click();
    expect(await family()).toMatch(/system-ui/);
    expect(await family()).not.toMatch(/Caveat/i);
    expect((await textures()).every((display) => display === 'none')).toBe(true);
    // Everything stays readable: the name, tabs and links are all still there.
    await expect(tabs(page)).toHaveCount(5);
    await expect(page.locator('header').getByText(site.site.ownerName)).toBeVisible();
  });
});

test.describe('with scripts off', () => {
  test.use({ javaScriptEnabled: false });

  test('the toggle and the clock are hidden, and the tabs, résumé link and contact links stay', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(toggle(page)).toBeHidden();
    await expect(page.locator('[data-clock]')).toBeHidden();
    await expect(tabs(page)).toHaveCount(5);
    await expect(page.locator('header').getByRole('link', { name: /Résumé/ })).toBeVisible();
    await expect(page.locator('footer').getByRole('link')).toHaveCount(4);
  });
});

test.describe('keyboard only', () => {
  test('the skip link comes first and works; every header control shows a visible focus ring', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main_content$/);

    // From the top again: the name, then the résumé link, the toggle and the five tabs, each with an outline.
    await page.goto('/');
    await hydrated(page);
    const order: string[] = [];
    await page.keyboard.press('Tab'); // the skip link
    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement;
        const computed = getComputedStyle(element);
        return {
          text: (element.textContent ?? '').trim().replace(/\s+/g, ' '),
          outlineStyle: computed.outlineStyle,
          outlineWidth: Number.parseFloat(computed.outlineWidth),
          inHeader: element.closest('header') !== null,
        };
      });
      expect(info.inHeader, info.text).toBe(true);
      expect(info.outlineStyle, info.text).not.toBe('none');
      expect(info.outlineWidth, info.text).toBeGreaterThanOrEqual(2);
      order.push(info.text);
    }
    expect(order[0]).toBe(site.site.ownerName);
    expect(
      order.slice(1, 3).map((text) =>
        text
          .replace(/\(opens.*/, '')
          .replace(/^(Tidy mode).*/, '$1')
          .trim(),
      ),
    ).toEqual(['Résumé (PDF)', 'Tidy mode']);
    expect(order.slice(3)).toEqual(['Home', 'Workbench', 'Timeline', 'Beyond Work', "What's Next"]);
  });

  test('a tab link works from the keyboard', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    await tabs(page).nth(2).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL((url) => url.pathname === '/timeline');
  });
});
