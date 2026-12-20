'use client';

import { usePathname } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { silenceNextAnnouncer } from '../announcer.ts';
import { setSiteOrigin } from '../canonical-address.ts';
import { focusElement, fragmentTarget } from '../focus.ts';
import { pageArrivedAnnounce, pageArrivedScroll, pageLoaded } from '../page-changes.ts';
import { startScrollTracking } from '../scroll-steps.ts';

/** Off screen, still announced: the polite live region is for screen readers only. */
const hidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: 0,
};

/**
 * Page navigation (D-062, FR-GLB-11): the Navigation module's one mounted piece. It renders nothing visible,
 * only an empty polite live region (so the server's markup is the same for everyone), and when the page's path
 * changes it scrolls, moves focus to the new page's `<h1>`, sends *page viewed* and announces the title.
 * On the first load it sends *page viewed* once, gives focus to a fragment's target and restores a reload's scroll position. It sits after the frame in the root layout, outside `<main>`, so the page
 * fade (Behaviours) never touches it and it is never remounted between tabs.
 *
 * The behaviour itself is in plain modules beside this folder (page-changes.ts, scroll-steps.ts, focus.ts);
 * this is the React glue: it knows when the path changes.
 */
export function PageNavigation({ origin }: Readonly<{ origin: string }>) {
  const pathname = usePathname() ?? '';
  const [message, setMessage] = useState('');
  // The path of the page on screen as last handled; `null` until the first one.
  const shown = useRef<string | null>(null);
  const sayLater = useRef(0);

  /**
   * Sets the live region's message. The region is emptied first and filled a frame later, so a message equal to
   * the one before it (two pages with the same title) is still a change a screen reader announces.
   */
  const say = useCallback((text: string) => {
    window.cancelAnimationFrame(sayLater.current);
    setMessage('');
    sayLater.current = window.requestAnimationFrame(() => setMessage(text));
  }, []);

  useLayoutEffect(() => {
    setSiteOrigin(origin);
  }, [origin]);

  useLayoutEffect(() => {
    if (shown.current === pathname) return; // also a Strict Mode re-run
    const firstLoad = shown.current === null;
    shown.current = pathname;
    if (firstLoad) return; // the first load is handled once the page has hydrated (below)
    pageArrivedScroll(pathname);
    // A page that arrives from a router push already has its fragment's element; focus follows the rule in focus.ts.
    pageArrivedAnnounce(pathname, origin, say);
  }, [pathname, origin, say]);

  useEffect(() => {
    // A passive effect runs after hydration has committed, so the changes `pageLoaded` makes to the markup (a
    // fragment target's tabindex) never land on elements React has not adopted yet.
    pageLoaded(window.location.pathname, origin);
    const stopScroll = startScrollTracking(() => shown.current ?? '');
    const stopAnnouncer = silenceNextAnnouncer();
    // A plain `#link` on this page (the skip link, a link to an entry): focus what it names. Back and Forward
    // to another page are the page change's business, so only this page's own fragment changes count.
    const onHashChange = () => {
      const target = fragmentTarget();
      if (target !== null && window.location.pathname.replace(/(.)\/$/, '$1') === shown.current)
        focusElement(target, { scroll: false });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.cancelAnimationFrame(sayLater.current);
      stopScroll();
      stopAnnouncer();
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [origin]);

  return (
    <div role="status" aria-live="polite" aria-atomic="true" style={hidden}>
      {message}
    </div>
  );
}
