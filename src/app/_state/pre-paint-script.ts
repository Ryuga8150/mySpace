import {
  MAX_PRE_PAINT_KEYS,
  MAX_PRE_PAINT_RECORD_LENGTH,
  PLAYED_KEY,
  PLAYED_KEY_PATTERN,
  SCRIPT_ATTRIBUTE,
  SCRAP_ATTRIBUTE,
  SETTLE_KEY_ATTRIBUTE,
  TIDY_ATTRIBUTE,
  TIDY_KEY,
  TIDY_ON,
} from './storage-keys.ts';

/**
 * The text of the script that runs in `<head>`, before the first paint (owner-approved, T4 brief; T4b).
 *
 * It does three things, each in its own place so a failure in one cannot stop another:
 *
 *  1. Sets `data-js` on `<html>`, FIRST and outside any storage access. The styles use it to know scripts are
 *     running (so settling may hold scraps back, with a safety net); a blocked `sessionStorage` must never be
 *     able to stop it.
 *  2. Tidy mode. The server always renders the scrapbook (D-041's default) because it cannot know the tab's
 *     storage, so a visitor who turned tidy mode on would see the scrapbook flash on every refresh. The script
 *     puts `data-tidy` on `<html>` before anything paints, so the styles show tidy mode from the first frame.
 *  3. Sections that have already settled in this tab (D-079: "refreshing a section shows the final state"). The
 *     server holds every section's scraps back (`data-settle="pending"`), because it cannot know what played.
 *     Left alone, a refresh would paint them hidden and then fade them in at hydration. So the script adds ONE
 *     `<style>` element that tells the scraps of each played section to skip the hold: they are in their final
 *     place in the first frame, and when React takes over the section simply becomes `done` (nothing changes).
 *
 * Why a `<style>` element and not an attribute on `<html>`: the rule has to pick out one section's scraps by the
 * section's own key, and CSS cannot compare an attribute of `<html>` with an attribute of another element. An
 * attribute on `<html>` would need one hand-written rule per section in the stylesheet, which someone has to
 * remember to extend with every new section. The generated rule is `[data-settle-key="<key>"] [data-scrap]`
 * with `animation: none !important` (the stylesheet's own rules are more specific, so `!important` is what
 * wins; "no animation" leaves a scrap in its own final state, which is exactly what is wanted).
 *
 * Reading the played record is strict, because anyone can edit their own sessionStorage:
 *  - the raw text is ignored if it is longer than MAX_PRE_PAINT_RECORD_LENGTH characters;
 *  - it must parse to an array, and only entries that are strings of exactly the shape SettleSection writes
 *    (PLAYED_KEY_PATTERN) are used, so no quote, bracket or `</style>` can ever reach the CSS;
 *  - duplicates are dropped and at most MAX_PRE_PAINT_KEYS keys are used, the MOST RECENT ones (the store appends
 *    keys in play order, so the newest are at the end; the oldest are the ones left held if there are too many);
 *  - any failure (bad JSON, blocked storage) is swallowed: the section is then simply held back, as on a first
 *    visit, and appears after hydration (the behaviour treats it as played either way).
 * Sections are not nested: the rule would also free the scraps of a section inside a played one. SettleSection
 * refuses (at render, so at build) a section key whose record key PLAYED_KEY_PATTERN would not accept, so a section
 * can never be silently left out of this.
 *
 * The played part runs in a function of its own, so its working variables never become globals on `window`.
 *
 * It is plain ES5-style code on purpose: it runs on every first paint of every page, in every browser, with no
 * build step between this text and the browser. Keep it tiny.
 */
export const PRE_PAINT_SCRIPT = [
  `document.documentElement.setAttribute(${JSON.stringify(SCRIPT_ATTRIBUTE)}, '');`,
  'try {',
  `  if (window.sessionStorage.getItem(${JSON.stringify(TIDY_KEY)}) === ${JSON.stringify(TIDY_ON)}) {`,
  `    document.documentElement.setAttribute(${JSON.stringify(TIDY_ATTRIBUTE)}, ${JSON.stringify(TIDY_ON)});`,
  '  }',
  '} catch (_) { /* storage unavailable: stay in scrapbook mode (the D-041 default) */ }',
  'try {',
  '  (function () {', // its own scope: nothing here may become a global
  `    var raw = window.sessionStorage.getItem(${JSON.stringify(PLAYED_KEY)});`,
  `    if (!raw || raw.length > ${MAX_PRE_PAINT_RECORD_LENGTH}) return;`,
  '    var list = JSON.parse(raw), keys = [], css = "", i, key;',
  '    if (!Array.isArray(list)) return;',
  // From the newest entry back (the store appends in play order), so the cap keeps the most recent keys.
  `    for (i = list.length - 1; i >= 0 && keys.length < ${MAX_PRE_PAINT_KEYS}; i--) {`,
  '      key = list[i];',
  `      if (typeof key === "string" && ${PLAYED_KEY_PATTERN.toString()}.test(key) && keys.indexOf(key) < 0) {`,
  '        keys.push(key);',
  `        css = '[${SETTLE_KEY_ATTRIBUTE}="' + key + '"] [${SCRAP_ATTRIBUTE}]{animation:none!important}' + css;`,
  '      }',
  '    }',
  '    if (css) {',
  '      var style = document.createElement("style");',
  '      style.textContent = css;',
  '      document.head.appendChild(style);',
  '    }',
  '  })();',
  '} catch (_) { /* unreadable record: sections are held back, as on a first visit */ }',
].join('\n');
