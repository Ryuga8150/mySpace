import { StrictMode, useEffect } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { listenToAnnouncements } from '@/app/_navigation/announcements.ts';
import {
  canonicalAddress,
  normalisePath,
  setSiteOrigin,
} from '@/app/_navigation/canonical-address.ts';
import { pageArrivedAnnounce, pageLoaded } from '@/app/_navigation/page-changes.ts';
import { EntriesPage } from './entries-page.tsx';

/**
 * The Navigation harness's page script: hydrates in strict mode (as the app does), records every announcement
 * the way a listener would, and exposes the page-arrival step so a test can drive it without a router.
 */
const w = window as unknown as {
  __events: Array<Record<string, unknown>>;
  __messages: string[];
  __arrive: (
    path: string,
    title?: string,
    canonical?: 'set' | 'none' | 'keep',
    delayMs?: number,
  ) => void;
  __listen: (kind: 'good' | 'throwing') => () => void;
};
w.__events = [];
w.__messages = [];
setSiteOrigin('https://harness.test');
listenToAnnouncements({
  pageViewed: (event) => w.__events.push({ pageViewed: event }),
  entryOpened: (event) => w.__events.push({ entryOpened: event }),
});
w.__listen = (kind) =>
  listenToAnnouncements(
    kind === 'throwing'
      ? {
          pageViewed: () => {
            throw new Error('a broken listener');
          },
          entryOpened: () => {
            throw new Error('a broken listener');
          },
        }
      : { entryOpened: (event) => w.__events.push({ second: event }) },
  );
// What the app does when its router lands a new page: the title and the canonical link change (a moment later
// when `delayMs` says so), then Navigation's arrival step runs. `canonical`: `set` writes the page's own canonical
// link, `none` removes it (a page that has none, like the 404), `keep` leaves the last page's link in place.
w.__arrive = (path, title, canonical = 'set', delayMs = 0) => {
  if (title !== undefined) document.title = title;
  const write = () => {
    if (canonical === 'keep') return;
    for (const link of document.querySelectorAll('link[rel="canonical"]')) link.remove();
    if (canonical === 'none') return;
    const link = document.createElement('link');
    link.rel = 'canonical';
    link.href = canonicalAddress('https://harness.test', normalisePath(path));
    document.head.appendChild(link);
  };
  if (delayMs === 0) write();
  else setTimeout(write, delayMs);
  pageArrivedAnnounce(path, 'https://harness.test', (message) => w.__messages.push(message));
};

/** Like the app's PageNavigation: the first-load step runs in a passive effect, after hydration has committed. */
function HydrationDone() {
  useEffect(() => {
    pageLoaded(location.pathname, 'https://harness.test');
    document.documentElement.setAttribute('data-harness-hydrated', '');
  }, []);
  return null;
}

const root = document.getElementById('root');
if (root !== null) {
  hydrateRoot(
    root,
    <StrictMode>
      <EntriesPage />
      <HydrationDone />
    </StrictMode>,
  );
}
