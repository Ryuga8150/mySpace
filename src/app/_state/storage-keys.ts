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
