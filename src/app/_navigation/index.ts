/**
 * Module:        Navigation
 * Purpose:       The rules for moving around the site (D-062, D-137), on top of the App Router: moving focus and
 *                announcing the page, one history step per page, anchored entries that change only the
 *                fragment, scroll position saved per step, and the announcements to whoever listens.
 * Exposes:       For client components (the entry hook is a React hook, so a server file never imports this face):
 *                `PageNavigation` (mounted once, in the root layout, with the site's origin; the layout imports it
 *                from `page-navigation/index.ts`).
 *                Entries: `useOpenEntry()`, `getOpenEntry()`, `openEntry(id)`, `closeEntry()`.
 *                Announcements: `listenToAnnouncements(listener)` with the types `PageViewed`, `EntryOpened`,
 *                `AnnouncementListener` (modules.md §8: exactly these two announcements).
 *                Addresses: `canonicalAddress(origin, path)`, `normalisePath(path)`.
 *                (Page metadata is `metadata.ts`, imported by the route files; it is server-side and kept out of
 *                this face so a client component importing it never pulls the data contract in.)
 * May depend on: Next's router hooks, React, and the contract's client-safe addresses. Not the data loader, not
 *                the frame, not sections, not App state.
 * Announcements: Sends *page viewed* (the page loaded, then every page navigation, for pages with a canonical address only) and *entry opened* (an entry
 *                opened in place, never closed). Hears none. In v1 nothing listens (D-147).
 * Owns:          Which entry is open (the address's fragment), focus after a page change, the saved scroll
 *                position of each history step (`sessionStorage` key `myspace:scroll`), the canonical address.
 *                It animates nothing: the 150 ms page fade is Behaviours', the entry motion is M3's.
 */
export { PageNavigation } from './page-navigation/index.ts';
export {
  listenToAnnouncements,
  type AnnouncementListener,
  type EntryOpened,
  type PageViewed,
} from './announcements.ts';
export { canonicalAddress, normalisePath } from './canonical-address.ts';
export { closeEntry, getOpenEntry, openEntry, useOpenEntry } from './entries.ts';
