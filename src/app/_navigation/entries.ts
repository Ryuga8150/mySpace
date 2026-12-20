import { useSyncExternalStore } from 'react';
import { announceEntryOpened } from './announcements.ts';
import { currentPageAddress } from './canonical-address.ts';

/**
 * Anchored entries (D-062, FR-GLB-11, modules.md §5): which case-study or build-log entry is open on the
 * page. Navigation owns it, and it lives in the address's fragment, so there is one truth: opening or closing
 * an entry rewrites only the fragment, keeps the page's canonical address, adds no history step (it replaces
 * the current one), and a Back or Forward to a step brings back the entry that step had open.
 *
 * The fragment can also name something that is not an entry (the skip link's `#main_content`). That is harmless:
 * a component opens only when `useOpenEntry()` equals its own ID.
 *
 * M3's expanding components use `useOpenEntry()`, `openEntry()` and `closeEntry()`; they never touch the
 * address themselves.
 */

/** The ID named by the address's fragment, or `null` when there is none. */
export function fragmentToEntry(hash: string): string | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (raw === '') return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw; // a malformed escape: use the text as it is, rather than fail
  }
}

/** The fragment text for an entry ID (without the `#`). */
export function entryToFragment(id: string): string {
  return encodeURIComponent(id);
}

/** The entry the address says is open now, or `null`. (Always `null` on the server.) */
export function getOpenEntry(): string | null {
  return typeof window === 'undefined' ? null : fragmentToEntry(window.location.hash);
}

const subscribers = new Set<() => void>();

function notify(): void {
  for (const subscriber of [...subscribers]) subscriber();
}

/** Watches the places the fragment can change from outside: Back/Forward, a plain `#link`, a router push. */
function watchAddress(): () => void {
  window.addEventListener('popstate', notify);
  window.addEventListener('hashchange', notify);
  // A router's own push (Next's Link) fires neither event. The Navigation API, where there is one, sees it.
  const navigation = (window as { navigation?: EventTarget }).navigation;
  navigation?.addEventListener('currententrychange', notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener('hashchange', notify);
    navigation?.removeEventListener('currententrychange', notify);
  };
}

let stopWatching: (() => void) | undefined;

function subscribe(onChange: () => void): () => void {
  subscribers.add(onChange);
  stopWatching ??= watchAddress();
  return () => {
    subscribers.delete(onChange);
    if (subscribers.size === 0) {
      stopWatching?.();
      stopWatching = undefined;
    }
  };
}

/** Which entry is open, as a React hook. `null` while rendering on the server and for the first client render. */
export function useOpenEntry(): string | null {
  return useSyncExternalStore(subscribe, getOpenEntry, () => null);
}

/** Rewrites the fragment of the current step (no new step, same path and query). Next's own state is kept. */
function replaceFragment(fragment: string | null): void {
  const { pathname, search } = window.location;
  const url = `${pathname}${search}${fragment === null ? '' : `#${fragment}`}`;
  const state: unknown = window.history.state;
  window.history.replaceState(
    typeof state === 'object' && state !== null ? { ...state } : state,
    '',
    url,
  );
  // `replaceState` fires no event in most browsers, so tell the watchers ourselves.
  notify();
}

/**
 * Opens an entry: sets the fragment, adds no history step, and sends *entry opened* with the entry's ID and its
 * page's canonical address. Opening the entry that is already open does nothing.
 */
export function openEntry(id: string): void {
  if (id === '' || getOpenEntry() === id) return;
  replaceFragment(entryToFragment(id));
  announceEntryOpened(id, currentPageAddress());
}

/** Closes the open entry: clears the fragment, adds no history step, sends nothing. */
export function closeEntry(): void {
  if (getOpenEntry() === null) return;
  replaceFragment(null);
}
