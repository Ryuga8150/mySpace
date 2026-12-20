/**
 * Next's own route announcer. Next adds an assertive live region (`<next-route-announcer>`, in a shadow root)
 * that reads out the page title after a navigation. Navigation announces the title in its own polite live
 * region, so with both on screen a screen reader would say it twice. This keeps Next's out of the
 * accessibility tree (`aria-hidden` on its host), so exactly one announcement is made.
 *
 * Next creates the announcer after the page's scripts start, so this also watches the body for it.
 * If a Next release renames or removes it, nothing here finds it and nothing breaks: a browser test notices.
 */
const NEXT_ANNOUNCER = 'next-route-announcer';

/**
 * Hides Next's announcer from assistive technology, now and whenever one is added later. The watch lasts for the
 * page's lifetime (it only looks at the body's own children, so it is cheap), because Next removes and re-adds
 * the announcer if its router remounts. Returns the function that stops watching.
 */
export function silenceNextAnnouncer(): () => void {
  const hide = (): void => {
    for (const announcer of Array.from(document.getElementsByTagName(NEXT_ANNOUNCER)))
      if (announcer.getAttribute('aria-hidden') !== 'true')
        announcer.setAttribute('aria-hidden', 'true');
  };
  hide();
  const observer = new MutationObserver(hide);
  observer.observe(document.body, { childList: true });
  return () => observer.disconnect();
}
