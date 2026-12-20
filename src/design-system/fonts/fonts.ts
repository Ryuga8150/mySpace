import localFont from 'next/font/local';

/**
 * The two web fonts (D-072), served with the site: no request to a font service ever leaves it (NFR-PRIV-01).
 * The files come from the pinned @fontsource packages in node_modules and are copied into the build by
 * next/font, which also adds a size-matched fallback so text does not jump when a font arrives (NFR-PERF-01).
 *
 * Only the Latin, normal-style .woff2 files are used, and only the weights design-system.md §4 lists. That is
 * exactly three files in out/_next/static/media/ (tests/e2e/fonts-self-hosted.spec.ts checks it).
 *
 * next/font needs each font loader called at module level, so the two calls stay here.
 */

/** Handwriting: red-pen asides, captions, polaroid labels. Decorative until needed, so not preloaded. */
const caveat = localFont({
  src: [
    {
      path: '../../../node_modules/@fontsource/caveat/files/caveat-latin-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../../node_modules/@fontsource/caveat/files/caveat-latin-500-normal.woff2',
      weight: '500',
      style: 'normal',
    },
  ],
  variable: '--font-hand',
  display: 'swap',
  preload: false,
  fallback: ['cursive'],
});

/** Editorial: the headlines, so it is preloaded. */
const instrumentSerif = localFont({
  src: '../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2',
  weight: '400',
  style: 'normal',
  variable: '--font-serif',
  display: 'swap',
  preload: true,
  fallback: ['Georgia', 'serif'],
  // Size the stand-in text like a serif face (Times New Roman), not next/font's default Arial, so a headline
  // does not jump from a sans face to a serif one when the font arrives (NFR-PERF-01).
  adjustFontFallback: 'Times New Roman',
});

/** The class names that define --font-hand and --font-serif. Put them on <html>, once. */
export const fontVariableClasses = `${caveat.variable} ${instrumentSerif.variable}`;
