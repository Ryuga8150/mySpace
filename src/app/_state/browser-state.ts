import { createAppState } from './app-state.ts';

/**
 * The one App state store of this page, wired to the real browser. Created at import but it touches nothing
 * until something asks, so importing it on the server (where the root layout reads the pre-paint script from
 * the same public face) is harmless: the server never asks.
 *
 * Reading `window.sessionStorage` can itself throw a `SecurityError` in a blocked browser; the store catches
 * that (app-state.ts).
 */
export const appState = createAppState({
  storage: () => (typeof window === 'undefined' ? undefined : window.sessionStorage),
  root: () => (typeof document === 'undefined' ? undefined : document.documentElement),
});
