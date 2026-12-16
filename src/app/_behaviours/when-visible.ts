/*
 * Behaviours' internal helper (see settle-section/index.ts for the module card).
 */

/**
 * Calls `onVisible` once, when `element` first scrolls into view. Returns the function that stops watching
 * (React runs it when an effect is cleaned up, including the extra clean-up strict mode does in development).
 *
 * A scrap must never stay held back because a browser feature is missing, so if there is no
 * `IntersectionObserver`, or it throws, `onVisible` is called on the next tick instead: the section simply
 * settles at once. The call is deferred, never synchronous, so a caller's state update is not made while its
 * effect is still running.
 *
 * "In view" means any part of the section is on the screen. (An earlier version ignored the bottom tenth of the
 * screen, and a short section sitting entirely inside it at the end of a page never counted. Reaching the
 * screen at all is the simplest rule that settles every section a visitor can see, and one far below the fold
 * still waits.)
 *
 * The browser is injected so a test can use a fake.
 */
export interface VisibilityObserverLike {
  observe(element: Element): void;
  disconnect(): void;
}
export type ObserverConstructor = new (
  callback: (entries: ReadonlyArray<{ readonly isIntersecting: boolean }>) => void,
) => VisibilityObserverLike;

export function whenVisible(
  element: Element,
  onVisible: () => void,
  Observer: ObserverConstructor | undefined = globalThis.IntersectionObserver as
    ObserverConstructor | undefined,
): () => void {
  const soon = (): (() => void) => {
    const timer = setTimeout(onVisible, 0);
    return () => clearTimeout(timer);
  };
  if (Observer === undefined) return soon();
  try {
    const observer: VisibilityObserverLike = new Observer((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      onVisible();
    });
    observer.observe(element);
    return () => observer.disconnect();
  } catch {
    return soon();
  }
}
