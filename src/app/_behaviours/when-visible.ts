/**
 * Calls `onVisible` once, when `element` first scrolls into view. Returns the function that stops watching
 * (React runs it when an effect is cleaned up, including the extra clean-up strict mode does in development).
 *
 * A scrap must never stay held back because a browser feature is missing, so if there is no
 * `IntersectionObserver`, or it throws, `onVisible` is called on the next tick instead: the section simply
 * settles at once. The call is deferred, never synchronous, so a caller's state update is not made while its
 * effect is still running.
 *
 * The bottom tenth of the screen doesn't count as "in view": a section whose very top edge has just appeared
 * hasn't really arrived yet.
 *
 * The browser is injected so a test can use a fake.
 */
export interface VisibilityObserverLike {
  observe(element: Element): void;
  disconnect(): void;
}
export type ObserverConstructor = new (
  callback: (entries: ReadonlyArray<{ readonly isIntersecting: boolean }>) => void,
  options?: { readonly rootMargin?: string },
) => VisibilityObserverLike;

export const ROOT_MARGIN = '0px 0px -10% 0px';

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
    const observer: VisibilityObserverLike = new Observer(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        onVisible();
      },
      { rootMargin: ROOT_MARGIN },
    );
    observer.observe(element);
    return () => observer.disconnect();
  } catch {
    return soon();
  }
}
