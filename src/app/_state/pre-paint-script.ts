import { SCRIPT_ATTRIBUTE, TIDY_ATTRIBUTE, TIDY_KEY, TIDY_ON } from './storage-keys.ts';

/**
 * The text of the script that runs in `<head>`, before the first paint (owner-approved, T4 brief).
 *
 * Why it exists: the server always renders the scrapbook (D-041's default) because it cannot know the tab's
 * storage. Without this, a visitor who turned tidy mode on would see the scrapbook flash for a moment on every
 * refresh. The script puts `data-tidy` on `<html>` before anything paints, so the styles show tidy mode from the
 * first frame. Nothing waits for React.
 *
 * Two things matter and each has a test:
 *  1. `data-js` is set FIRST and outside any storage access. The styles use it to know scripts are running (so
 *     settling may hold scraps back, with a safety net); a blocked `sessionStorage` must never be able to stop it.
 *  2. Reading the storage is in its own `try`/`catch`. If storage is unavailable the page stays in scrapbook
 *     mode, the D-041 default, and no error shows.
 *
 * It is plain ES5-style code on purpose: it runs on every first paint of every page, in every browser, with no
 * build step between this text and the browser.
 */
export const PRE_PAINT_SCRIPT = [
  `document.documentElement.setAttribute(${JSON.stringify(SCRIPT_ATTRIBUTE)}, '');`,
  'try {',
  `  if (window.sessionStorage.getItem(${JSON.stringify(TIDY_KEY)}) === ${JSON.stringify(TIDY_ON)}) {`,
  `    document.documentElement.setAttribute(${JSON.stringify(TIDY_ATTRIBUTE)}, ${JSON.stringify(TIDY_ON)});`,
  '  }',
  '} catch (_) { /* storage unavailable: stay in scrapbook mode (the D-041 default) */ }',
].join('\n');
