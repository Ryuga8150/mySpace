'use client';

import { useEffect, useRef, useState, type AnimationEvent, type ReactNode } from 'react';
import { Settling } from '@/design-system/settling/index.ts';
import { markPlayed, useShouldPlay, useTidy } from '../../_state/index.ts';
import { useRenderedByServer, useHydrating } from '../hydration.ts';
import { useReducedMotion } from '../reduced-motion.ts';
import { settleState, type SettlePhase } from '../settle-state.ts';
import { whenVisible } from '../when-visible.ts';

/**
 * The settling behaviour (D-079, FR-GLB-07): decides WHEN the scraps inside a section settle. How they look
 * and how long they take is the design system's (Settling); whether they have played is App state's.
 *
 * Wrap a section's content in it and give it a `sectionKey`, one per section ("home", "workbench"...). The
 * scraps inside (`data-scrap`, ordered by `--scrap-index`) settle once, the first time the section scrolls into
 * view in this browser tab. A refresh, or coming back to the section, shows them already in place. For a long
 * page, wrap each part in its own SettleSection with its own key.
 *
 * It does not play, and does not count as played:
 *  - in tidy mode (there are no scraps to see; turning tidy mode off later still lets it play, as the preview
 *    sheet does), or
 *  - under reduced motion (nothing animates; the scraps are simply in place).
 * That choice follows the preview sheet: an animation nobody could see has not "played".
 *
 * Scraps are never left hidden. Without scripts the styles never hold anything back. If scripts load but never
 * take over, a timer in the stylesheet reveals them. If `IntersectionObserver` is missing the section settles
 * at once (when-visible.ts). The first paint of a first load shows the scraps waiting (`pending`), not in place,
 * so there is no frame where a scrap is shown and then pulled back to settle.
 */
export function SettleSection({
  sectionKey,
  children,
}: Readonly<{ sectionKey: string; children?: ReactNode }>) {
  // One record per kind of animation. The red-pen circle (M3) will use its own prefix.
  const key = `settle:${sectionKey}`;
  const shouldPlay = useShouldPlay(key);
  const tidy = useTidy();
  const reducedMotion = useReducedMotion();
  const hydrating = useHydrating();
  const fromServer = useRenderedByServer();
  const [phase, setPhase] = useState<SettlePhase>('idle');
  const wrapper = useRef<HTMLDivElement>(null);

  // Tidy mode or reduced motion arriving while it plays ends it: the scraps vanish or stop, so it is over, and
  // it must not start again when they come back. (Adjusting state while rendering is React's own pattern for this.)
  if (phase === 'playing' && (tidy || reducedMotion)) setPhase('finished');

  useEffect(() => {
    const element = wrapper.current;
    if (hydrating || phase !== 'idle' || !shouldPlay || reducedMotion || element === null) return;
    return whenVisible(element, () => {
      setPhase('playing');
      markPlayed(key);
    });
  }, [hydrating, phase, shouldPlay, reducedMotion, key]);

  const onAnimationEnd = (event: AnimationEvent<HTMLDivElement>): void => {
    if (phase === 'playing' && !playingNow(event.currentTarget)) setPhase('finished');
  };

  const state = settleState({ hydrating, fromServer, phase, shouldPlay, reducedMotion });
  return (
    <Settling ref={wrapper} state={state} onAnimationEnd={onAnimationEnd}>
      {children}
    </Settling>
  );
}

/** Is any scrap inside still animating? (`getAnimations` is missing in very old browsers: then nothing is.) */
function playingNow(element: HTMLElement | null): boolean {
  if (element === null || typeof element.getAnimations !== 'function') return false;
  return element
    .getAnimations({ subtree: true })
    .some(
      (animation) =>
        animation.playState === 'running' &&
        animation.effect instanceof KeyframeEffect &&
        animation.effect.target instanceof Element &&
        animation.effect.target.hasAttribute('data-scrap'),
    );
}
