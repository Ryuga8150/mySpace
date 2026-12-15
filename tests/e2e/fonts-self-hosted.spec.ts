import { readdirSync } from 'node:fs';
import path from 'node:path';
import { expect, PHOTO_HOST, test } from './support/test.ts';
import { pages, repoRoot } from './support/site.ts';

/**
 * Self-hosted fonts (D-072, NFR-PRIV-01, design-system.md §4): the two typefaces are files of the site itself,
 * so a visit makes no request to a font service or any other host. Two checks:
 *
 *   1. the built output holds exactly three .woff2 font files (Caveat 400 and 500, Instrument Serif 400),
 *      so no weight or style slips in unseen;
 *   2. on every page, every request goes to the site's own origin, except photo images, which live at their
 *      own public hosts by design (D-152; here they are answered locally under the reserved host example.com).
 */

test('the build holds exactly three font files (.woff2) in _next/static/media', () => {
  const folder = path.join(repoRoot, 'out/_next/static/media');
  // Only fonts are counted: another kind of file in this folder (an image a component imports) is not a font.
  const fonts = readdirSync(folder)
    .filter((file) => file.endsWith('.woff2'))
    .sort();
  expect(fonts, fonts.join('\n')).toHaveLength(3);
  expect(fonts.filter((file) => file.startsWith('caveat_latin_400'))).toHaveLength(1);
  expect(fonts.filter((file) => file.startsWith('caveat_latin_500'))).toHaveLength(1);
  expect(fonts.filter((file) => file.startsWith('instrument_serif_latin_400'))).toHaveLength(1);
});

for (const entry of pages) {
  test(`${entry.path}: no request leaves the site's own origin (photos aside)`, async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1').origin;
    const outside: string[] = [];
    const fonts: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (!/^https?:$/.test(url.protocol)) return; // data: and blob: never leave the browser
      if (request.resourceType() === 'font') fonts.push(url.href);
      if (url.origin === origin) return;
      // The only thing allowed to come from elsewhere is a photo, at its own host (D-152).
      if (url.hostname === PHOTO_HOST && request.resourceType() === 'image') return;
      outside.push(`${request.resourceType()} ${url.href}`);
    });

    await page.goto(entry.path);
    await page.waitForLoadState('networkidle');

    expect(outside, 'requests to another origin').toEqual([]);
    // Any font the page used came from the site itself.
    expect(fonts.every((href) => href.startsWith(`${origin}/_next/static/media/`))).toBe(true);
  });
}

test('Home loads its headline font from the site (the preloaded Instrument Serif)', async ({
  page,
  baseURL,
}) => {
  const fonts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fonts.push(request.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(
    fonts.some((href) => href.startsWith(`${baseURL}/_next/static/media/instrument_serif_`)),
  ).toBe(true);
});
