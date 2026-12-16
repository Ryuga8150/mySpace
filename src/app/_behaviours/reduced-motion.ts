import { useSyncExternalStore } from 'react';

/*
 * Behaviours' internal helper (see settle-section/index.ts for the module card).
 */

/**
 * Does the visitor ask for reduced motion? (D-079, NFR-A11Y-03: reduced motion turns off all animation.)
 *
 * The styles already switch every animation off under this setting, so this is only for the behaviours that
 * decide whether to start one at all, and for not recording an animation as "played" when nobody saw it. It
 * follows the setting if the visitor changes it while the page is open.
 */
const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const list = window.matchMedia(QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
}

const read = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia(QUERY).matches;

/** True when the visitor prefers reduced motion. The server (and the hydration pass) say false. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
