import { useState, useSyncExternalStore } from 'react';

/*
 * Behaviours' internal helper (see settle-section/index.ts for the module card).
 */

const noSubscription = (): (() => void) => () => {};

/** True during the hydration pass (adopting the server's markup), false in every later render. */
export function useHydrating(): boolean {
  // React uses the server snapshot while it hydrates and the client snapshot at every other time.
  return useSyncExternalStore(
    noSubscription,
    () => false,
    () => true,
  );
}

/**
 * Was this component part of the HTML the server sent (a first load or a refresh)? False when it was mounted
 * afterwards in the browser, as happens when the visitor navigates to its page. Decided once, at the first
 * render, and kept.
 */
export function useRenderedByServer(): boolean {
  const hydrating = useHydrating();
  const [rendered] = useState(hydrating);
  return rendered;
}
