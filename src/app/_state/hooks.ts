'use client';

import { useSyncExternalStore } from 'react';
import { appState } from './browser-state.ts';

/*
 * The React side of App state. This file is marked "use client" so the root layout, a server component that
 * reads the pre-paint script from the same public face, can import the face without pulling React's
 * client-only hooks into the server build.
 */

/**
 * Is tidy mode on? Re-renders when it changes. The server (and the hydration pass) always say "off": the server
 * renders the scrapbook, and the pre-paint script already shows tidy mode from the first frame, so the page
 * never flashes. React then re-renders with the real answer.
 */
export function useTidy(): boolean {
  return useSyncExternalStore(appState.subscribe, appState.isTidy, () => false);
}

/**
 * Should this animation play now? Re-renders when the answer changes. The server answers "yes", because the
 * markup it sends is the "about to settle" markup; the browser corrects it right after hydration.
 */
export function useShouldPlay(key: string): boolean {
  return useSyncExternalStore(
    appState.subscribe,
    () => appState.shouldPlay(key),
    () => true,
  );
}
