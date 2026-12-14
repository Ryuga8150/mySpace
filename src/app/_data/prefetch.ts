import { SECTION_IDS, SECTION_PATHS } from '@/contract/published/addresses.ts';

/**
 * The prefetch policy (D-142, evaluation.md §5; owned by Data access, modules.md §5).
 *
 * - The tabs never prefetch on view (they are plain links with `prefetch={false}`).
 * - After Home's `load` event the four other sections are prefetched, always the same four routes in the same
 *   order:
 *   - where `requestIdleCallback` exists (feature detection, not browser name): called with a 2 s timeout, so
 *     it runs at the first idle period or when the timeout fires;
 *   - where it doesn't: a fixed 1 s `setTimeout` after `load`.
 * - This file is pure: the browser's pieces are passed in, so tests drive it with fakes.
 */

/** The four routes, in this order: every section except Home, in tab order. */
export const PREFETCH_ROUTES: readonly string[] = SECTION_IDS.filter((id) => id !== 'home').map(
  (id) => SECTION_PATHS[id],
);

/** `requestIdleCallback`'s timeout, in ms. */
export const IDLE_TIMEOUT_MS = 2000;

/** The fixed delay after `load` where `requestIdleCallback` isn't supported, in ms. */
export const FALLBACK_DELAY_MS = 1000;

/** The browser pieces the trigger needs. */
export interface PrefetchEnv {
  /** True when the page's `load` event has already happened (`document.readyState === 'complete'`). */
  isLoaded(): boolean;
  /** Run `callback` once, on the window's `load` event. Returns a function that stops listening. */
  onLoad(callback: () => void): () => void;
  /** `requestIdleCallback` and its canceller, or `undefined` where the browser has none. */
  idle?: {
    request(callback: () => void, options: { timeout: number }): number;
    cancel(handle: number): void;
  };
  setTimeout(callback: () => void, ms: number): number;
  clearTimeout(handle: number): void;
}

/**
 * Start the trigger. `prefetch` is called once per route, in `routes` order, exactly once overall; `onFired`
 * is called just before the first prefetch (the caller uses it to avoid scheduling again). Returns a function
 * that cancels anything still pending (effect clean-up).
 */
export function schedulePrefetch(
  routes: readonly string[],
  prefetch: (route: string) => void,
  env: PrefetchEnv,
  onFired: () => void = () => {},
): () => void {
  let fired = false;
  let cancelPending: () => void = () => {};

  const run = (): void => {
    if (fired) return;
    fired = true;
    onFired();
    for (const route of routes) prefetch(route);
  };

  const afterLoad = (): void => {
    if (env.idle !== undefined) {
      const { idle } = env;
      const handle = idle.request(run, { timeout: IDLE_TIMEOUT_MS });
      cancelPending = () => idle.cancel(handle);
    } else {
      const handle = env.setTimeout(run, FALLBACK_DELAY_MS);
      cancelPending = () => env.clearTimeout(handle);
    }
  };

  if (env.isLoaded()) {
    afterLoad();
  } else {
    cancelPending = env.onLoad(() => {
      afterLoad();
    });
  }

  return () => cancelPending();
}

/** The real browser's pieces. Call only in the browser. */
export function browserPrefetchEnv(): PrefetchEnv {
  const idle =
    typeof window.requestIdleCallback === 'function'
      ? {
          request: (callback: () => void, options: { timeout: number }) =>
            window.requestIdleCallback(callback, options),
          cancel: (handle: number) => window.cancelIdleCallback(handle),
        }
      : undefined;
  return {
    isLoaded: () => document.readyState === 'complete',
    onLoad: (callback) => {
      window.addEventListener('load', callback, { once: true });
      return () => window.removeEventListener('load', callback);
    },
    ...(idle === undefined ? {} : { idle }),
    setTimeout: (callback, ms) => window.setTimeout(callback, ms),
    clearTimeout: (handle) => window.clearTimeout(handle),
  };
}
