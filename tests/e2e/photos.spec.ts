import { expect, test } from './support/test.ts';
import { pages, site } from './support/site.ts';

/**
 * D-152, evaluation.md §14 item 10, M1 plan §4.3 ("No CI test requires a real third-party media host"): photos
 * are plain external https addresses, rendered where the page says, lazy except the hero, and their space is
 * reserved. The photo host (example.com) is answered locally by the test guard, so nothing here touches the
 * network; a request to any other host fails the test.
 */

const PHOTO_KEYS = new Set(['cover', 'photo', 'photos', 'diagram']);

interface PhotoData {
  url: string;
  alt?: string;
  decorative: boolean;
}

/** Every photo a page slice holds (address, alt text, decorative or not), found under the keys photos live under. */
function photosOf(value: unknown, under = false, found: PhotoData[] = []): PhotoData[] {
  if (Array.isArray(value)) {
    for (const item of value) photosOf(item, under, found);
  } else if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (under && typeof record['url'] === 'string' && typeof record['decorative'] === 'boolean') {
      found.push(record as unknown as PhotoData);
    } else if (
      under &&
      typeof record['url'] === 'string' &&
      typeof record['description'] === 'string'
    ) {
      // A diagram: its description is its text alternative.
      found.push({ url: record['url'], alt: record['description'], decorative: false });
    } else {
      for (const [key, child] of Object.entries(record))
        photosOf(child, under || PHOTO_KEYS.has(key), found);
    }
  }
  return found;
}

const sliceOf = (entry: (typeof pages)[number]) =>
  entry.kind === 'section'
    ? site.pages[entry.id as keyof typeof site.pages]
    : [...site.projects, ...site.trips].find((page) => page.meta.path === entry.path);

for (const entry of pages) {
  test.describe(entry.path, () => {
    const photos = photosOf(sliceOf(entry));
    const expected = [...new Set(photos.map((photo) => photo.url))];

    test("renders every photo of its data as an <img> with the data's address and alt text", async ({
      page,
      guards,
    }) => {
      await page.goto(entry.path);
      const images = await page.locator('main img').evaluateAll((list) =>
        list.map((img) => ({
          src: img.getAttribute('src'),
          alt: img.getAttribute('alt'),
          loading: img.getAttribute('loading'),
          priority: img.getAttribute('fetchpriority'),
          missingAlt: img.hasAttribute('data-missing-alt'),
        })),
      );
      const sources = images.map((image) => image.src);
      for (const url of expected) expect(sources, url).toContain(url);
      expect(images.length).toBeGreaterThanOrEqual(expected.length);
      for (const photo of photos) {
        const shown = images.find((image) => image.src === photo.url);
        // The alt text is the data's, or empty for a decorative photo.
        expect(shown?.alt, `alt text of ${photo.url}`).toBe(
          photo.decorative ? '' : (photo.alt ?? ''),
        );
      }
      for (const image of images) {
        expect(image.src, 'an https address').toMatch(/^https:\/\//);
        expect(image.alt, `alt text on ${image.src}`).not.toBeNull();
        expect(image.missingAlt, `alt text missing on ${image.src}`).toBe(false);
      }

      // Lazy by default; only the Home hero loads eagerly, with high priority (T3, D-080).
      const eager = images.filter((image) => image.loading !== 'lazy');
      if (entry.path === '/') {
        expect(eager.map((image) => image.src)).toEqual([site.pages.home.hero.photo.url]);
        expect(eager[0]?.priority).toBe('high');
      } else {
        expect(eager).toEqual([]);
      }

      // Every photo, once scrolled to, is requested from its host and shows (the host is answered locally).
      for (const handle of await page.locator('main img').all()) {
        await handle.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            handle.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
          )
          .toBe(true);
      }
      for (const url of expected) expect(guards.photoRequests, url).toContain(url);
      for (const url of guards.photoRequests) expect(new URL(url).hostname).toBe('example.com');
    });

    // A page with no photos has no space to reserve.
    const withPhotos = expected.length > 0 ? test : test.skip;
    withPhotos(
      "reserves each photo's space before the photo arrives, so nothing moves when it does",
      async ({ page }) => {
        let release: () => void = () => {};
        const held = new Promise<void>((resolve) => (release = resolve));
        await page.route('https://example.com/**', async (route) => {
          await held;
          await route.fallback();
        });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(entry.path, { waitUntil: 'domcontentloaded' });
        const slots = () =>
          page.evaluate(() =>
            [...document.querySelectorAll('main img')].map((img) => {
              const box = (img.parentElement as HTMLElement).getBoundingClientRect();
              return { height: Math.round(box.height), width: Math.round(box.width) };
            }),
          );
        const before = await slots();
        expect(before.length).toBeGreaterThan(0);
        for (const box of before)
          expect(box.height, 'a reserved slot has height').toBeGreaterThan(20);
        release();
        for (const handle of await page.locator('main img').all())
          await handle.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        expect(await slots()).toEqual(before);
      },
    );
  });
}

test.describe('when a photo host does not answer', () => {
  test.use({ expectedConsoleErrors: [/Failed to load resource/] });

  test('the slots stay, with their alt text, and the page still works', async ({ page }) => {
    const project = site.projects[0]!;
    await page.route('https://example.com/**', (route) => route.abort('failed'));
    await page.goto(project.meta.path);
    const images = page.locator('main img');
    expect(await images.count()).toBeGreaterThan(0);
    for (const handle of await images.all()) await handle.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const shown = await images.evaluateAll((list) =>
      list.map((img) => ({
        src: img.getAttribute('src'),
        alt: img.getAttribute('alt'),
        slotHeight: (img.parentElement as HTMLElement).offsetHeight,
        loaded: (img as HTMLImageElement).naturalWidth > 0,
      })),
    );
    for (const photo of photosOf(project)) {
      const image = shown.find((candidate) => candidate.src === photo.url);
      expect(image?.alt).toBe(photo.decorative ? '' : (photo.alt ?? ''));
    }
    for (const image of shown) {
      expect(image.loaded).toBe(false);
      expect(image.slotHeight, 'the slot keeps its space').toBeGreaterThan(20);
    }
    await expect(page.locator('h1')).toHaveText(project.meta.title);
  });
});
