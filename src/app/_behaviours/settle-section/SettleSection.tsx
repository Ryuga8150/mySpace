'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
  type ReactNode,
} from 'react';
import { Settling } from '@/design-system/settling/index.ts';
import { markPlayed, PLAYED_KEY_PATTERN, useShouldPlay, useTidy } from '../../_state/index.ts';
import { useRenderedByServer, useHydrating } from '../hydration.ts';
import { useReducedMotion } from '../reduced-motion.ts';
import { scrapsShownOnScreen } from '../scraps-shown.ts';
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
 * What keeps scraps from staying hidden, and where it stops:
 *  - Without scripts the styles never hold anything back.
 *  - If scripts load but never take over, a timer in the stylesheet shows the scraps (SETTLE_FAILSAFE_MS).
 *  - If `IntersectionObserver` is missing or throws, the section settles at once (when-visible.ts).
 *  - A section settles as soon as any part of it is on the screen (when-visible.ts).
 *  - It is NOT guarded against the page's scripts dying after they took over: a section still waiting then stays
 *    held, because waiting has no timer (a timer would show far-below sections before they are reached).
 *
 * No jump on a first load. The server's first paint has the scraps waiting (`pending`), not in place, so a scrap
 * above the fold is never shown and then pulled back to settle. On a refresh in a tab where the section has
 * already played, the pre-paint script (App state) releases its scraps before the first paint, found by the
 * `data-settle-key` this renders, so they are in their final place from the first frame and the section just
 * becomes `done` when the scripts take over: no fade, no movement. That holds when the script could read the
 * record: if storage is blocked or the record was edited by hand, the scraps stay held and appear at takeover.
 *
 * The section key. Keys follow the section, or the part of a long page, never an entry: one key per
 * `SettleSection`, so a handful per page. The script only acts on keys of the shape `settle:` + 1 to 40 letters,
 * digits, `_` or `-` (App state's `PLAYED_KEY_PATTERN`), and a key it would ignore would leave the section held
 * on every refresh and popping in at hydration, silently. So a section key that does not fit throws at render:
 * pages are prerendered, so a bad key fails the build, not the visitor. If hydration is slower than the safety timer
 * and the timer has already shown scraps on screen, the behaviour takes over without touching them: it leaves
 * them as they are (`done`) and records the section as played (scraps-shown.ts, decided from the scraps' own
 * animations at the moment of takeover).
 */
export function SettleSection({
  sectionKey,
  children,
}: Readonly<{ sectionKey: string; children?: ReactNode }>) {
  // One record per kind of animation. The red-pen circle (M3) will use its own prefix.
  const key = `settle:${sectionKey}`;
  if (!PLAYED_KEY_PATTERN.test(key)) {
    throw new Error(
      `SettleSection: sectionKey ${JSON.stringify(sectionKey)} is not allowed. It must be 1 to 40 characters, ` +
        'each a letter, a digit, "_" or "-" (for example "home" or "build-log"), so that the pre-paint script ' +
        'can release the section on a refresh. Use one key per section or page part, never one per entry.',
    );
  }
  const shouldPlay = useShouldPlay(key);
  const tidy = useTidy();
  const reducedMotion = useReducedMotion();
  const hydrating = useHydrating();
  const fromServer = useRenderedByServer();
  const [phase, setPhase] = useState<SettlePhase>('idle');
  const [shownEarly, setShownEarly] = useState(false);
  const wrapper = useRef<HTMLDivElement | null>(null);
  const checked = useRef(false);

  // Runs once, in the commit that adopts the server's markup: the scraps' own animations are then still the
  // stylesheet timer's, which React has not changed yet. (A ref callback, because by the time an effect or the
  // next render looks, the markup has already moved on.)
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      wrapper.current = element;
      if (element === null || !fromServer || checked.current) return;
      checked.current = true;
      if (scrapsShownOnScreen(element)) {
        markPlayed(key);
        setShownEarly(true);
      }
    },
    [fromServer, key],
  );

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

  const state = settleState({
    hydrating,
    shownEarly,
    phase,
    shouldPlay,
    reducedMotion,
  });
  return (
    <Settling ref={attach} state={state} settleKey={key} onAnimationEnd={onAnimationEnd}>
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
