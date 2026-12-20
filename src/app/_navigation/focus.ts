import { fragmentToEntry } from './entries.ts';

/**
 * Moving focus (D-062, FR-GLB-11). After a page navigation, focus goes to the page's `<h1>` (or, when the
 * address has a fragment, to the entry it names) so keyboard and screen-reader users start at the new page
 * instead of at the link they pressed.
 *
 * Next's own router leaves focus alone after a navigation ("resetting focus on navigation is deferred"), so
 * nothing else moves it. These functions never scroll unless asked: the page's scroll position is Navigation's
 * to decide (scroll-steps.ts), not a side effect of focusing.
 */

/** The main landmark's id, kept by the frame (T5) and the skip link. */
export const MAIN_ID = 'main_content';

/**
 * Focuses an element. One that is not focusable by itself (a heading, a container) gets `tabindex="-1"` only
 * while it holds focus, and no outline: it is a place to start reading from, not a control, so a ring would be
 * a jump with no meaning. A control keeps its own focus ring. Returns whether the element has focus.
 */
export function focusElement(element: HTMLElement, options: { scroll: boolean }): boolean {
  const preventScroll = !options.scroll;
  element.focus({ preventScroll });
  if (document.activeElement === element) return true;
  if (element.hasAttribute('tabindex')) return false; // focusable by design, but not now (hidden, disabled)

  const outline = element.style.getPropertyValue('outline');
  const outlinePriority = element.style.getPropertyPriority('outline');
  element.setAttribute('tabindex', '-1');
  element.style.setProperty('outline', 'none');
  const release = () => {
    element.removeAttribute('tabindex');
    if (outline === '') element.style.removeProperty('outline');
    else element.style.setProperty('outline', outline, outlinePriority);
  };
  element.focus({ preventScroll });
  if (document.activeElement !== element) {
    release();
    return false;
  }
  element.addEventListener('blur', release, { once: true });
  return true;
}

/** The element the address's fragment names, or `null` when there is no fragment or nothing has that ID. */
export function fragmentTarget(hash: string = window.location.hash): HTMLElement | null {
  const id = fragmentToEntry(hash);
  return id === null ? null : document.getElementById(id);
}

/** The page's `<h1>` inside `<main>`, or `<main>` itself when the page has none. */
export function mainHeading(): HTMLElement | null {
  const main = document.getElementById(MAIN_ID);
  return main?.querySelector<HTMLElement>('h1') ?? main;
}

/**
 * Where focus goes on arriving at a page: the fragment's element if there is one, otherwise the page's `<h1>`.
 * A fragment that names nothing, or names something that cannot take focus (hidden, collapsed), is not an
 * error: focus goes to the heading.
 */
export function focusArrival(): boolean {
  const target = fragmentTarget();
  if (target !== null && focusElement(target, { scroll: false })) return true;
  const heading = mainHeading();
  return heading === null ? false : focusElement(heading, { scroll: false });
}
