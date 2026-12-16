import type { Page } from '@playwright/test';
import { expect, test } from './support/test.ts';
import { startHarness, type Harness } from './harness/server.ts';

/**
 * Settling (D-079, FR-GLB-07) in a real browser, with the real behaviours, App state and stylesheets, on the
 * fixture markup of ./harness (no page of the app has scraps yet).
 *
 * What these prove, in the order of the T4 brief and the coordinator's two extra points:
 *  - a first load holds the scraps back (so a scrap above the fold is never shown in place and then pulled back),
 *    settles each section once when it scrolls into view, and ends exactly where the placement put it;
 *  - a reload in the same tab shows the final state without settling again;
 *  - if scripts never take over, the stylesheet's timer shows the scraps;
 *  - reduced motion, tidy mode, no scripts, no IntersectionObserver and a blocked sessionStorage all leave the
 *    scraps visible (or hidden by tidy mode) and throw nothing.
 */

// The first request of a worker compiles the page's modules; give a loaded machine room.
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

/** What each fixture scrap's own opacity is (Page.tsx): settling must end on it, not on 1. */
const OWN_OPACITY = ['0.55', '1', '0.85'];

/** Records every animation that starts, and (once a frame) the first top scrap's state, opacity and offsets. */
async function record(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as {
      __starts: string[];
      __frames: Array<[string, number, string, string]>;
    };
    w.__starts = [];
    w.__frames = [];
    document.addEventListener(
      'animationstart',
      (event) => w.__starts.push((event as AnimationEvent).animationName),
      true,
    );
    const tick = () => {
      const scrap = document.querySelector('[data-scrap]');
      const section = document.querySelector('[data-settle]');
      if (scrap !== null && section !== null) {
        const style = getComputedStyle(scrap);
        w.__frames.push([
          section.getAttribute('data-settle') ?? '',
          Number(style.opacity),
          style.translate,
          style.rotate,
        ]);
      }
      if (performance.now() < 8000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

const open = async (page: Page): Promise<void> => {
  await page.goto(`${harness.origin}/page`);
};

/** The `data-settle` value of each section (top, bottom). */
const states = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-settle]')].map((e) => e.getAttribute('data-settle') ?? ''),
  );

/** Waits until the page's scripts have taken over (no section is `pending` any more). */
const takenOver = (page: Page) =>
  page.waitForFunction(() =>
    [...document.querySelectorAll('[data-settle]')].every(
      (e) => e.getAttribute('data-settle') !== 'pending',
    ),
  );

const scrapStyles = (page: Page, section: 'top' | 'bottom') =>
  page.evaluate((which) => {
    const root = document.querySelectorAll('[data-settle]')[which === 'top' ? 0 : 1];
    return [...(root?.querySelectorAll('[data-scrap]') ?? [])].map((el) => {
      const style = getComputedStyle(el);
      return {
        opacity: style.opacity,
        translate: style.translate,
        rotate: style.rotate,
        transform: style.transform,
        display: style.display,
      };
    });
  }, section);

const played = (page: Page): Promise<string[] | null> =>
  page.evaluate(() => {
    const raw = sessionStorage.getItem('myspace:played');
    return raw === null ? null : (JSON.parse(raw) as string[]);
  });

const frames = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { __frames: Array<[string, number, string, string]> }).__frames,
  );
const starts = (page: Page) =>
  page.evaluate(() => (window as unknown as { __starts: string[] }).__starts);

/** Every scrap sits on its own opacity and its own `transform`, with no leftover translate or rotate. */
async function expectFinal(page: Page, section: 'top' | 'bottom'): Promise<void> {
  const scraps = await scrapStyles(page, section);
  expect(scraps).toHaveLength(3);
  scraps.forEach((scrap, index) => {
    expect(scrap.opacity).toBe(OWN_OPACITY[index]);
    expect(scrap.translate).toBe('none');
    expect(scrap.rotate).toBe('none');
    // The placement's `transform` was never touched (the shared contract): a real rotation is still there.
    expect(scrap.transform).toMatch(/^matrix\(/);
  });
}

test.describe('a first visit', () => {
  test('is sent held back, never shows a scrap before it plays, settles each section once and ends in place', async ({
    page,
    request,
  }) => {
    // The server's markup is the held-back one.
    const html = await (await request.get(`${harness.origin}/page`)).text();
    expect(html).toContain('data-settle="pending"');
    expect(html).toContain('data-scrap');

    await record(page);
    await open(page);
    await takenOver(page);
    await expect.poll(() => states(page)).toEqual(['done', 'waiting']);

    // Strictly never visible while waiting: no frame where a scrap is shown, in place, before it settles.
    const seen = await frames(page);
    expect(seen.length).toBeGreaterThan(10);
    for (const [state, opacity] of seen) {
      if (state === 'pending' || state === 'waiting') expect(opacity).toBe(0);
    }
    // While it played it did move: a frame with an offset and a turn, and a frame in between.
    expect(seen.some(([state, , translate]) => state === 'play' && translate !== 'none')).toBe(
      true,
    );
    expect(seen.some(([state, opacity]) => state === 'play' && opacity > 0 && opacity < 0.5)).toBe(
      true,
    );

    await expectFinal(page, 'top');
    expect(await played(page)).toEqual(['settle:top']);

    // The section below the fold is still waiting, with its scraps held.
    expect((await scrapStyles(page, 'bottom')).map((s) => s.opacity)).toEqual(['0', '0', '0']);

    // Scrolling it into view settles it, once.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => states(page)).toEqual(['done', 'done']);
    await expectFinal(page, 'bottom');
    expect(await played(page)).toEqual(['settle:top', 'settle:bottom']);

    // Strict mode ran every effect twice, and each scrap still settled exactly once.
    const settles = (await starts(page)).filter((name) => name.includes('settle'));
    expect(settles).toHaveLength(6);
  });
});

test.describe('a reload in the same tab', () => {
  test('shows the final state without settling again', async ({ page }) => {
    await open(page);
    await takenOver(page);
    await expect.poll(() => states(page)).toEqual(['done', 'waiting']);
    expect(await played(page)).toEqual(['settle:top']);

    await record(page);
    await page.reload();
    await takenOver(page);
    await expect.poll(() => states(page)).toEqual(['revealed', 'waiting']);

    // Final state (once the short fade-in of the held-back first paint has ended), and the record is not touched.
    await expect
      .poll(async () => (await scrapStyles(page, 'top')).map((s) => s.opacity))
      .toEqual(OWN_OPACITY);
    await expectFinal(page, 'top');
    expect(await played(page)).toEqual(['settle:top']);

    // No settle animation ran on the section that had played, and nothing ever moved: only a fade of opacity.
    await page.waitForTimeout(400);
    const names = await starts(page);
    expect(names.filter((name) => name.includes('settle'))).toEqual([]);
    expect(names.filter((name) => name.includes('hold') || name.includes('fade-in'))).not.toEqual(
      [],
    ); // the held-back first paint was there; the section below is still waiting
    const seen = await frames(page);
    for (const [, , translate, rotate] of seen) {
      expect(translate).toBe('none');
      expect(rotate).toBe('none');
    }

    // The section that never played still plays when it is reached.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => states(page)).toEqual(['revealed', 'done']);
    expect(await played(page)).toEqual(['settle:top', 'settle:bottom']);
  });

  test('a new tab starts fresh and settles again', async ({ browser }) => {
    // Playwright pages of one context share storage; a separate context is what a new tab is.
    const contexts = [await browser.newContext(), await browser.newContext()];
    try {
      for (const context of contexts) {
        const page = await context.newPage();
        await page.goto(`${harness.origin}/page`);
        await takenOver(page);
        await expect.poll(() => states(page)).toEqual(['done', 'waiting']);
        expect(await played(page)).toEqual(['settle:top']);
      }
    } finally {
      for (const context of contexts) await context.close();
    }
  });
});

test.describe('when the page`s scripts never take over', () => {
  test.use({ expectedConsoleErrors: [/Failed to load resource/] });

  test('data-js is set, the scraps are held, and the stylesheet timer then shows them', async ({
    page,
  }) => {
    await page.route('**/tests/e2e/harness/client.tsx*', (route) => route.abort());
    await record(page);
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('data-js', '');

    // Shown by the stylesheet alone, each on its own opacity, with nothing moved.
    await expect
      .poll(async () => (await scrapStyles(page, 'top')).map((s) => s.opacity), { timeout: 20_000 })
      .toEqual(OWN_OPACITY);
    expect(await states(page)).toEqual(['pending', 'pending']);
    await expectFinal(page, 'top');
    await expectFinal(page, 'bottom');

    // ...and until then they were held: the very first frames had nothing visible, so nothing was ever
    // shown in place and then taken away.
    const seen = await frames(page);
    expect(seen[0]?.[0]).toBe('pending');
    expect(seen[0]?.[1]).toBe(0);
    for (const [state, opacity] of seen) {
      expect(state).toBe('pending');
      if (opacity > 0) break;
    }
    // The scripts really were not running.
    expect(await page.locator('html[data-harness-hydrated]').count()).toBe(0);
  });
});

test.describe('the other ways it must not break', () => {
  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('shows everything in its final state, animates nothing and records nothing', async ({
      page,
    }) => {
      await record(page);
      await open(page);
      await takenOver(page);
      await expect.poll(() => states(page)).toEqual(['revealed', 'revealed']);
      await expectFinal(page, 'top');
      await expectFinal(page, 'bottom');
      expect(await starts(page)).toEqual([]);
      for (const [, opacity] of await frames(page)) expect(opacity).toBeGreaterThan(0.5);
      expect(await played(page)).toBeNull();
    });
  });

  test('without scripts there is no data-js and the scraps are plain and visible', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await context.route(
        (url) => url.origin !== harness.origin,
        (route) => route.abort(),
      );
      await page.goto(`${harness.origin}/page`);
      await expect(page.locator('html')).not.toHaveAttribute('data-js', /.*/);
      await expectFinal(page, 'top');
      await expectFinal(page, 'bottom');
    } finally {
      await context.close();
    }
  });

  test('a tab in tidy mode hides the scraps before the first paint, plays nothing and records nothing', async ({
    page,
  }) => {
    await page.addInitScript(() => sessionStorage.setItem('myspace:tidy', 'on'));
    await record(page);
    await open(page);
    await takenOver(page);
    await expect(page.locator('html')).toHaveAttribute('data-tidy', 'on');
    expect((await scrapStyles(page, 'top')).map((s) => s.display)).toEqual([
      'none',
      'none',
      'none',
    ]);
    expect(await played(page)).toBeNull();
    expect((await starts(page)).filter((name) => name.includes('settle'))).toEqual([]);
  });

  test('turning tidy mode off in a tab where nothing has played lets the section settle then', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        sessionStorage.setItem('myspace:tidy', 'on');
      }
    });
    await open(page);
    await takenOver(page);
    await expect(page.locator('html')).toHaveAttribute('data-tidy', 'on');
    expect(await played(page)).toBeNull();

    await page.locator('#toggle-tidy').click();
    await expect(page.locator('html')).not.toHaveAttribute('data-tidy', /.*/);
    expect(await page.evaluate(() => sessionStorage.getItem('myspace:tidy'))).toBe('off');
    await expect.poll(() => states(page)).toEqual(['done', 'waiting']);
    expect(await played(page)).toEqual(['settle:top']);
    await expectFinal(page, 'top');

    // And turning it back on later does not make a finished section play again.
    await page.locator('#toggle-tidy').click();
    await page.locator('#toggle-tidy').click();
    await page.waitForTimeout(300);
    expect((await states(page))[0]).toBe('done');
  });

  test('without IntersectionObserver the sections settle at once instead of staying held', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'IntersectionObserver');
    });
    await open(page);
    await takenOver(page);
    await expect.poll(() => states(page)).toEqual(['done', 'done']);
    await expectFinal(page, 'top');
    await expectFinal(page, 'bottom');
  });

  test('a blocked sessionStorage leaves data-js set, throws nothing, and everything still works for the page view', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() {
          throw new DOMException('The operation is insecure.', 'SecurityError');
        },
      });
    });
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('data-js', '');
    await takenOver(page);
    await expect.poll(() => states(page)).toEqual(['done', 'waiting']);
    await expectFinal(page, 'top');

    // The toggle still works, in memory, with data-tidy following. (The guards fail the test on any error.)
    await page.locator('#toggle-tidy').click();
    await expect(page.locator('html')).toHaveAttribute('data-tidy', 'on');
    await page.locator('#toggle-tidy').click();
    await expect(page.locator('html')).not.toHaveAttribute('data-tidy', /.*/);
  });
});
