/**
 * Behaviours' internal helper (see settle-section/index.ts for the module card).
 *
 * Has the page already SHOWN this section's scraps to the visitor, on its own, before the page's scripts took
 * over? That happens when hydration is slower than the stylesheet's safety timer (SETTLE_FAILSAFE_MS): the
 * timer fades the held-back scraps in. If the scripts then took over and held the scraps back again, they would
 * appear, vanish and settle: a visible jump. So the behaviour asks first, at the moment it takes over.
 *
 * The answer comes from what really happened, not from the clock: a scrap whose animation has left its delay
 * (the timer has fired) and which is inside the screen right now. A scrap still in its delay, one far below the
 * screen, one hidden by tidy mode and one under reduced motion (no animation at all) all answer no.
 */
export function scrapsShownOnScreen(wrapper: HTMLElement): boolean {
  if (typeof wrapper.getAnimations !== 'function') return false;
  return wrapper.getAnimations({ subtree: true }).some((animation) => {
    const effect = animation.effect;
    if (!(effect instanceof KeyframeEffect)) return false;
    const target = effect.target;
    if (!(target instanceof Element) || !target.hasAttribute('data-scrap')) return false;
    // Still inside its delay: the timer has not fired yet.
    const timing = effect.getComputedTiming();
    const elapsed = typeof timing.localTime === 'number' ? timing.localTime : 0;
    if (elapsed < Number(timing.delay ?? 0)) return false;
    const box = target.getBoundingClientRect();
    return (
      box.bottom > 0 &&
      box.top < window.innerHeight &&
      box.right > 0 &&
      box.left < window.innerWidth
    );
  });
}
