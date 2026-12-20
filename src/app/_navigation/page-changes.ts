import { announcePageViewed } from './announcements.ts';
import { canonicalAddress, normalisePath } from './canonical-address.ts';
import { focusArrival, fragmentTarget, focusElement, mainHeading } from './focus.ts';
import { restoreOnFirstLoad, settleScrollOnArrival } from './scroll-steps.ts';

/**
 * What Navigation does when a page appears (D-062, FR-GLB-11), in the order a visitor feels it:
 *   1. scroll: Back and Forward return to the saved position; a new page starts at the top (or at its fragment);
 *   2. focus: to the page's `<h1>`, or to the entry the fragment names;
 *   3. the *page viewed* announcement, with the page's canonical address, and only for a page that has one;
 *   4. a polite message for screen readers with the page's title.
 * The first load of a page sends *page viewed* (once, after hydration) and does nothing else of these but the
 * fragment's focus and a reload's saved position: the browser already announces and focuses a page it loads.
 */

/** How long to wait for the router to write the new title before announcing what is there. */
const TITLE_WAIT_MS = 500;

let announcedTitle = '';
let cancelTitleWait: (() => void) | undefined;

function titleNow(): string {
  if (document.title !== '') return document.title;
  return mainHeading()?.textContent?.trim() ?? '';
}

/** True once the document has a title that is not the one last announced (it is briefly empty while Next swaps it). */
const titleIsNew = () => document.title !== '' && document.title !== announcedTitle;

/**
 * Calls `then` with the page's title once the document has the new page's title. Next writes the title to the
 * head in the same commit as the page nearly always, but its head renders at a lower priority, so a title that
 * is empty or still the last page's is waited for, briefly (then the heading's text is used). A later call
 * cancels an earlier wait.
 */
function whenTitleIsNew(then: (title: string) => void): void {
  cancelTitleWait?.();
  const done = () => {
    cancelTitleWait?.();
    announcedTitle = titleNow();
    then(announcedTitle);
  };
  if (titleIsNew()) {
    done();
    return;
  }
  const observer = new MutationObserver(() => {
    if (titleIsNew()) done();
  });
  observer.observe(document.head, { childList: true, subtree: true, characterData: true });
  const timer = setTimeout(done, TITLE_WAIT_MS);
  cancelTitleWait = () => {
    observer.disconnect();
    clearTimeout(timer);
    cancelTitleWait = undefined;
  };
}

/** How long to wait for the router to write the new page's canonical link before deciding it has none. */
const CANONICAL_WAIT_MS = 500;

/** Does the document declare this address as its canonical one? */
const declaresCanonical = (address: string): boolean =>
  Array.from(document.querySelectorAll('link[rel="canonical"]')).some(
    (link) => link.getAttribute('href') === address,
  );

let cancelViewWait: (() => void) | undefined;

/**
 * Sends *page viewed* for a page, but only a page that has a canonical address: the one `address` names is sent
 * only if the page itself declares it in its `<link rel="canonical">`. A page with none (the 404, whatever
 * address the visitor typed) sends nothing, so visitor-controlled text never becomes an "address" that a
 * listener would count (modules.md §8, NFR-PRIV-01). The router writes the link a moment after the page lands,
 * so after a navigation (`wait`) it is waited for briefly; a later call cancels an earlier wait.
 */
function announceViewIfDeclared(address: string, wait: boolean): void {
  cancelViewWait?.();
  if (declaresCanonical(address)) {
    announcePageViewed(address);
    return;
  }
  if (!wait) return;
  const observer = new MutationObserver(() => {
    if (!declaresCanonical(address)) return;
    cancelViewWait?.();
    announcePageViewed(address);
  });
  observer.observe(document.head, { childList: true, subtree: true, attributes: true });
  const timer = setTimeout(() => cancelViewWait?.(), CANONICAL_WAIT_MS);
  cancelViewWait = () => {
    observer.disconnect();
    clearTimeout(timer);
    cancelViewWait = undefined;
  };
}

let loadViewSent = false;

/**
 * The page the visitor first loaded, at `path`. *Page viewed* is sent once for it if it has a canonical address
 * (the guard is for the document, so Strict Mode's second effect run, or a second call, sends nothing more, and
 * the first navigation afterwards sends its own). A fragment that names something gets focus (and the entry
 * state already follows the address); a reload gets its saved scroll position back. No focus move to the
 * heading and no live-region message: the browser does both for a page it loads.
 */
export function pageLoaded(path: string, origin: string): void {
  announcedTitle = document.title;
  if (!loadViewSent) {
    loadViewSent = true;
    announceViewIfDeclared(canonicalAddress(origin, normalisePath(path)), false);
  }
  const target = fragmentTarget();
  if (target !== null) focusElement(target, { scroll: false });
  restoreOnFirstLoad();
}

/** Scroll for a page that has just appeared. Call from a layout effect, before the first paint of the page. */
export function pageArrivedScroll(path: string): void {
  settleScrollOnArrival(normalisePath(path));
}

/**
 * Focus, the announcement and the live-region message for a page that has just appeared. `say` receives the
 * page's title, for the polite live region.
 */
export function pageArrivedAnnounce(
  path: string,
  origin: string,
  say: (message: string) => void,
): void {
  focusArrival();
  announceViewIfDeclared(canonicalAddress(origin, normalisePath(path)), true);
  whenTitleIsNew(say);
}
