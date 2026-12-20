/**
 * Next's own route announcer. Next adds an assertive live region (`<next-route-announcer>`, in a shadow root)
 * that reads out the page title after a navigation. Navigation announces the title in its own polite live
 * region, so with both on screen a screen reader would say it twice. This keeps Next's out of the
 * accessibility tree (`aria-hidden` on its host), so exactly one announcement is made.
 *
 * Next creates the announcer after the page's scripts start, so this watches the body until it appears.
 * If a Next release renames or removes it, nothing here finds it and nothing breaks: a browser test notices.
 */
const NEXT_ANNOUNCER = 'next-route-announcer';

/** Hides Next's announcer from assistive technology, now or when it appears. Returns the function that stops watching. */
export function silenceNextAnnouncer(): () => void {
  const hide = (): boolean => {
    const found = document.getElementsByTagName(NEXT_ANNOUNCER);
    for (const announcer of Array.from(found)) announcer.setAttribute('aria-hidden', 'true');
    return found.length > 0;
  };
  if (hide()) return () => undefined;
  const observer = new MutationObserver(() => {
    if (hide()) observer.disconnect();
  });
  observer.observe(document.body, { childList: true });
  return () => observer.disconnect();
}
