import { fragmentTarget } from './focus.ts';

/**
 * Scroll position, saved per history step and restored on Back and Forward (D-062, modules.md §5).
 *
 * A "step" is one entry in the browser's history. Each gets a small random ID, kept in that entry's own
 * `history.state` next to Next's internal fields, so it survives a reload. Next copies its state across its own
 * `replaceState` calls (and ours: opening an entry rewrites the fragment, see entries.ts) but writes a fresh
 * state for a new navigation, so a new step simply gets an ID the first time we look.
 *
 * Why not the browser's own scroll restoration? On Back the browser restores the scroll position before Next has
 * swapped the page in, onto the wrong page height. So while the scripts run, restoration is `manual` and this
 * file does it after the new page is in place. Without scripts the page is plain static HTML and the browser's
 * own restoration applies.
 *
 * Positions live in memory and in this tab's `sessionStorage` (`myspace:scroll`, the newest 64 steps), so a
 * reload restores too. Storage that is missing or throws only means positions are not kept across a reload.
 */

const STORAGE_KEY = 'myspace:scroll';
const STEP_FIELD = 'myspaceStep';
/** How many steps' positions are kept. The oldest go first. */
export const MAX_STEPS = 64;
/** The shape of a step ID. A stored record keeps only keys of this shape. */
export const STEP_ID_PATTERN = /^[a-z0-9-]{6,40}$/;
/** Frames a restore keeps trying while the page is still growing to the saved height (about half a second). */
const RESTORE_FRAMES = 30;

/** Reads a stored record strictly: an object of step ID to a non-negative number, newest last, at most MAX_STEPS. */
export function parsePositions(text: string | null): Map<string, number> {
  const kept = new Map<string, number>();
  if (text === null || text.length > 16_384) return kept;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return kept;
  }
  if (!Array.isArray(value)) return kept;
  for (const pair of value) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    const [id, y] = pair as [unknown, unknown];
    if (
      typeof id === 'string' &&
      STEP_ID_PATTERN.test(id) &&
      typeof y === 'number' &&
      y >= 0 &&
      Number.isFinite(y)
    )
      kept.set(id, Math.round(y));
  }
  return new Map([...kept].slice(-MAX_STEPS));
}

let positions: Map<string, number> | undefined;

function stored(): Map<string, number> {
  if (positions === undefined) {
    let text: string | null = null;
    try {
      text = window.sessionStorage.getItem(STORAGE_KEY);
    } catch {
      // storage blocked: positions live in memory only
    }
    positions = parsePositions(text);
  }
  return positions;
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;

/** Writes the positions to the tab's storage now. */
export function flushPositions(): void {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  if (positions === undefined) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...positions]));
  } catch {
    // full or blocked: nothing to do
  }
}

function remember(step: string, y: number): void {
  const map = stored();
  map.delete(step); // re-insert, so the newest are last
  map.set(step, Math.max(0, Math.round(y)));
  while (map.size > MAX_STEPS) map.delete(map.keys().next().value as string);
  saveTimer ??= setTimeout(flushPositions, 250);
}

/** The saved position of a step, or `undefined`. */
export function savedPosition(step: string | null): number | undefined {
  return step === null ? undefined : stored().get(step);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** The ID of the current history step, if it has one yet. */
export function peekStep(): string | null {
  const state: unknown = window.history.state;
  const id = isRecord(state) ? state[STEP_FIELD] : undefined;
  return typeof id === 'string' && STEP_ID_PATTERN.test(id) ? id : null;
}

function mintId(): string {
  const bytes = new Uint8Array(8);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => (byte % 36).toString(36)).join('');
}

/** The ID of the current history step. A step that has none gets one now (the same entry, the same address). */
export function currentStep(): string {
  const existing = peekStep();
  if (existing !== null) return existing;
  const id = mintId();
  const state: unknown = window.history.state;
  try {
    window.history.replaceState({ ...(isRecord(state) ? state : {}), [STEP_FIELD]: id }, '');
  } catch {
    // history is locked down: the ID lasts for this page view only
  }
  return id;
}

/**
 * How long after a click on a `#link` its own `popstate` is expected. The browser fires it within the same task
 * as the click, or at the latest the next one, so a few frames is generous; the shorter the window, the smaller
 * the chance of mistaking a real Back for it.
 */
const FRAGMENT_POPSTATE_MS = 50;
/** Until when the next `popstate` counts as the one a `#link` click fired (0: not expecting one). Used once. */
let fragmentClickUntil = 0;

/**
 * Is this click on a link whose `href` starts with `#` (a link to a fragment of the current page)? Only that
 * form: a link written as `/this-page#part` or with the full address is not one, because following it is a page
 * navigation as far as the router is concerned.
 */
function isFragmentLink(event: MouseEvent): boolean {
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  return link?.getAttribute('href')?.startsWith('#') ?? false;
}

/**
 * Is this click on a link that opens `path` afresh, in this tab? Such a click replaces a Back that is still
 * loading toward that same page: the visitor asked for the page again, so it must not come back with the old
 * position. Other clicks leave the Back alone: a link to another page (the page that lands is checked against
 * the note's path anyway), a `#` link on the page (the skip link resolves to the pending page's own path), a
 * link that opens elsewhere (`target`, another site), and anything that is not a link.
 */
function followsLinkTo(event: MouseEvent, path: string): boolean {
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (link === null) return false;
  const href = link.getAttribute('href') ?? '';
  const target = link.getAttribute('target');
  if (href.startsWith('#') || (target !== null && target !== '' && target !== '_self'))
    return false;
  const url = new URL(href, window.location.href);
  return url.origin === window.location.origin && url.pathname.replace(/(.)\/$/, '$1') === path;
}

/** The path a page is at, in the form `usePathname()` gives (no trailing slash). */
const here = () => window.location.pathname.replace(/(.)\/$/, '$1');

/** What a Back or Forward is heading for, noted when the browser tells us (`popstate`), used when the page lands. */
let traversal: { step: string | null; path: string } | null = null;

/**
 * The step whose page is on screen, as far as the page itself knows. Positions are saved under this, not under
 * whatever `history.state` says at the moment a scroll event is delivered: a scroll event is delivered a frame
 * late, and by then the browser may already have moved to the next step. It changes only when the new page has
 * landed (`settleScrollOnArrival`), or at once for a Back or Forward that stays on the same page.
 */
let activeStep: string | null = null;

/** Saves where the page on screen is scrolled to, under its step. */
function saveNow(): void {
  if (activeStep !== null && traversal === null) remember(activeStep, window.scrollY);
}

/** Takes the note about a Back or Forward in progress, if there is one. */
export function takeTraversal(): { step: string | null; path: string } | null {
  const taken = traversal;
  traversal = null;
  return taken;
}

let cancelRestore: (() => void) | undefined;

/**
 * Scrolls to a saved position, and keeps trying for a few frames while the page is still too short to reach it.
 * It stops as soon as the visitor scrolls or presses a key themselves, or another restore starts.
 */
export function scrollToPosition(y: number): void {
  cancelRestore?.();
  let frames = 0;
  let stopped = false;
  const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
  const stop = () => {
    stopped = true;
    for (const name of inputs) window.removeEventListener(name, stop);
    if (cancelRestore === stop) cancelRestore = undefined;
  };
  for (const name of inputs) window.addEventListener(name, stop, { passive: true });
  cancelRestore = stop;
  const attempt = () => {
    if (stopped) return;
    window.scrollTo({ top: y, left: 0, behavior: 'instant' });
    if (Math.abs(window.scrollY - y) <= 1 || ++frames >= RESTORE_FRAMES) stop();
    else window.requestAnimationFrame(attempt);
  };
  attempt();
}

/** Scrolls to the top of the page, ending any restore still in progress. */
export function scrollToTop(): void {
  cancelRestore?.();
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

/**
 * What the page does with its scroll position when it has just changed (called in a layout effect, so before the
 * first paint of the new page):
 *  - Back or Forward to a step with a saved position: that position.
 *  - Otherwise, an address with a fragment that names something: that element.
 *  - Otherwise the top: a new page starts at the top, even when the router would have left it where it was.
 * (A router's own push to an address with a fragment has already scrolled to it, so this repeats nothing.)
 */
export function settleScrollOnArrival(path: string): void {
  const noted = takeTraversal();
  // The note is for one page. If a different page landed, the Back it was noted for was abandoned (the visitor
  // followed a link before it finished), and its position belongs to a page that is not this one.
  const arrival = noted !== null && noted.path === path ? noted : null;
  activeStep = currentStep();
  const saved = arrival === null ? undefined : savedPosition(arrival.step);
  if (saved !== undefined) {
    scrollToPosition(saved);
    return;
  }
  const target = fragmentTarget();
  if (target !== null) {
    if (arrival !== null) target.scrollIntoView();
    return;
  }
  scrollToTop();
}

/**
 * The page the visitor reloaded to (or came back to from another site): if this step has a saved position, go
 * there; otherwise the browser has put the fragment (if any) in view already. Called once, on the first load.
 */
export function restoreOnFirstLoad(): void {
  activeStep = currentStep();
  const saved = savedPosition(peekStep());
  if (saved !== undefined) scrollToPosition(saved);
}

/**
 * Starts keeping positions: saves the scroll position under the current step as the visitor scrolls, notes Back
 * and Forward as they happen, and restores a position at once when the page does not change. Returns the
 * function that stops it. `renderedPath` says which page is on screen now.
 */
export function startScrollTracking(renderedPath: () => string): () => void {
  const previousMode = window.history.scrollRestoration;
  window.history.scrollRestoration = 'manual';
  activeStep = currentStep(); // the page we are on gets an ID before the first scroll

  // A click is the moment just before most page navigations: save the exact position then, in case the scroll
  // event for the last few pixels has not been delivered yet. (Capture, so it runs before the router's own.)
  const onClick = (event: MouseEvent) => {
    if (traversal !== null) {
      if (followsLinkTo(event, traversal.path)) traversal = null;
      else if (isFragmentLink(event)) fragmentClickUntil = performance.now() + FRAGMENT_POPSTATE_MS;
    }
    saveNow();
  };
  const onPopState = () => {
    // A `#link` clicked while a Back is loading makes the browser fire `popstate` for the new fragment step too.
    // That is not a Back, and must not replace the note of the one still loading. The window covers that one
    // `popstate` only: it is used up here, so a real Back or Forward right after is never taken for it.
    const expected = performance.now() < fragmentClickUntil;
    fragmentClickUntil = 0;
    if (traversal !== null && expected) return;
    saveNow(); // where the page we are leaving was left
    const step = peekStep();
    traversal = { step, path: here() };
    // Same page (a fragment-only step): no page change will come, so restore now. A different page restores
    // when it lands (settleScrollOnArrival, only if that page is the one the Back was heading for).
    if (here() === renderedPath()) {
      const saved = savedPosition(step);
      traversal = null;
      activeStep = currentStep();
      if (saved !== undefined) scrollToPosition(saved);
    }
  };
  const onLeave = () => {
    if (document.visibilityState === 'hidden') flushPositions();
  };

  window.addEventListener('scroll', saveNow, { passive: true });
  document.addEventListener('click', onClick, { capture: true });
  window.addEventListener('popstate', onPopState);
  window.addEventListener('pagehide', flushPositions);
  document.addEventListener('visibilitychange', onLeave);
  return () => {
    window.removeEventListener('scroll', saveNow);
    document.removeEventListener('click', onClick, { capture: true });
    window.removeEventListener('popstate', onPopState);
    window.removeEventListener('pagehide', flushPositions);
    document.removeEventListener('visibilitychange', onLeave);
    cancelRestore?.();
    flushPositions();
    window.history.scrollRestoration = previousMode;
  };
}
