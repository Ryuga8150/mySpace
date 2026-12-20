/**
 * The names App state writes under, in one place so the pre-paint script, the store and the tests can't
 * drift apart. Both live in `sessionStorage`, which is per browser tab: a refresh keeps them, a new tab starts
 * fresh (D-041, D-079).
 */

/** Tidy mode: "on" or "off". Absent means off, the default for a new tab (D-041). */
export const TIDY_KEY = 'myspace:tidy';

/** Which animations have already played in this tab: a JSON array of keys (D-079). */
export const PLAYED_KEY = 'myspace:played';

/** The value that means tidy mode is on. */
export const TIDY_ON = 'on';

/** The `<html>` attribute that carries tidy mode to the styles (the T3/T4 contract). Present as "on", else absent. */
export const TIDY_ATTRIBUTE = 'data-tidy';

/** The `<html>` attribute that says scripts are running (the T3/T4 contract). */
export const SCRIPT_ATTRIBUTE = 'data-js';

/**
 * The attribute a settling wrapper carries with its own played-record key (for example `settle:home`). The design
 * system's Settling renders it and the pre-paint script's style rules match it; the two meet only through this
 * name (no import crosses between them).
 */
export const SETTLE_KEY_ATTRIBUTE = 'data-settle-key';

/** The attribute every scrap carries (the T3/T4 shared contract). */
export const SCRAP_ATTRIBUTE = 'data-scrap';

/**
 * The only played-record keys the pre-paint script will act on: exactly the shape SettleSection writes
 * (`settle:` and the section's key). Nothing else is ever turned into CSS, so a hand-edited record cannot inject
 * a quote, a bracket or a `</style>`. Long enough for every real section key, short enough to stay tiny.
 */
export const PLAYED_KEY_PATTERN = /^settle:[A-Za-z0-9_-]{1,40}$/;

/** How many played keys the pre-paint script will use. More are ignored: those sections just settle after hydration. */
export const MAX_PRE_PAINT_KEYS = 32;

/** A played record longer than this (in characters) is not read by the pre-paint script at all. */
export const MAX_PRE_PAINT_RECORD_LENGTH = 4096;
