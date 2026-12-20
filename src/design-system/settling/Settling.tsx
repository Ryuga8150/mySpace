import type { AnimationEventHandler, CSSProperties, ReactNode, Ref } from 'react';
import styles from './settling.module.scss';

/**
 * The settling motion styles (D-079, design-system.md §10). A wrapper whose `data-settle` value tells the
 * scraps inside it (`[data-scrap]`, the shared contract) what to do. The styles and timings live here; WHEN to
 * change the value is a behaviour's job (the app's settle-section), which this component knows nothing about.
 *
 * The states:
 *  - `pending`   What the server renders. Scraps wait, invisible, so a scrap above the fold is never painted in
 *                its final place and then pulled back to settle (no visible jump). A built-in safety timer
 *                (SETTLE_FAILSAFE_MS) fades them in on its own if the page's scripts have not taken over by
 *                then. (If they do take over later, the behaviour leaves scraps the timer showed alone.)
 *                The one exception is a section that has already played in this tab: the app's pre-paint
 *                script switches the hold off for it before the first paint (it finds the section by its
 *                `settleKey`), so its scraps are in their final state at once and `pending` changes nothing
 *                for them. There is no fade, because there is nothing to fade from.
 *  - `waiting`   Scripts are running and this section hasn't scrolled into view yet: scraps are held, with no
 *                timer, until the behaviour says play. (No timer, so that a section far below the fold is not
 *                shown before it is reached; the cost is that it relies on the scripts staying alive.)
 *  - `play`      Scraps settle: over `--slow`, each `--stagger` after the one before (by `--scrap-index`).
 *  - `done`      Nothing at all: scraps are in their final state. Also what every visitor sees with no scripts,
 *                because the styles act only when `<html>` has `data-js`.
 *
 * Only `translate`, `rotate` and `opacity` ever animate, never `transform`: the placement (T3) uses `transform`
 * for the scrap's final position, and the separate properties compose with it instead of overwriting it
 * (shared contract). Tidy mode and reduced motion switch every state off in the stylesheet itself.
 *
 * It takes plain values only (modules.md §4).
 */
export const SETTLE_STATES = ['pending', 'waiting', 'play', 'done'] as const;
export type SettleState = (typeof SETTLE_STATES)[number];

/**
 * How long a `pending` section waits for scripts before its scraps appear on their own. Generous enough that a
 * normal page has hydrated long before, short enough that a page whose scripts fail still shows its scraps.
 * The stylesheet reads it through `--settle-failsafe`, so this is the one place the number lives.
 */
export const SETTLE_FAILSAFE_MS = 3000;

export interface SettlingProps {
  readonly state: SettleState;
  /**
   * The section's own key in the played record (for example `settle:home`), rendered as `data-settle-key`. The
   * app's pre-paint script uses it to find a section that has already played, before the first paint. Nothing
   * here reads it.
   */
  readonly settleKey?: string;
  /** The wrapper element, so a behaviour can watch it. */
  readonly ref?: Ref<HTMLDivElement>;
  /** Called when a scrap's animation ends (the event bubbles up from the scraps). */
  readonly onAnimationEnd?: AnimationEventHandler<HTMLDivElement>;
  readonly children?: ReactNode;
}

const failsafe = { '--settle-failsafe': `${SETTLE_FAILSAFE_MS}ms` } as CSSProperties;

export function Settling({ state, settleKey, ref, onAnimationEnd, children }: SettlingProps) {
  return (
    <div
      ref={ref}
      className={styles.scope}
      data-settle={state}
      data-settle-key={settleKey}
      style={failsafe}
      onAnimationEnd={onAnimationEnd}
    >
      {children}
    </div>
  );
}
