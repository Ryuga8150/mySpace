import type { SettleState } from '@/design-system/settling/index.ts';

/*
 * Behaviours' internal helper (see settle-section/index.ts for the module card).
 */

/**
 * Which `data-settle` value a section shows (the states are explained in the design system's Settling). Pure,
 * so the rules are tested without a browser.
 *
 *  - While the page is hydrating the markup must match what the server sent: `pending`.
 *  - If the stylesheet's safety timer had already shown the scraps on screen when the scripts took over (a slow
 *    hydration), they are left as they are: `done`. Holding them back again would make them vanish and settle.
 *  - Once the section has started playing it stays `play` until its scraps finish, whatever App state says (the
 *    moment it starts, it is recorded as played, so "should it play?" turns false).
 *  - Finished: `done`.
 *  - Otherwise, if it shouldn't play (already played in this tab, tidy mode) or the visitor wants reduced motion:
 *    nothing to do: `done`. A section that played earlier in this tab, on a refresh, was released by the pre-paint
 *    script before the first paint (when its key was valid and within the script's cap, which SettleSection checks
 *    for the key), so nothing changes at this moment; if the script could not read the record (blocked storage,
 *    a hand-edited value, more keys than its cap) the scraps were held and appear now. Under tidy mode and
 *    reduced motion the stylesheet shows no motion either way.
 *  - Otherwise it is waiting for the section to scroll into view.
 */
export type SettlePhase = 'idle' | 'playing' | 'finished';

export interface SettleInputs {
  /** This is the hydration pass: the server's markup is being adopted. */
  readonly hydrating: boolean;
  /** The safety timer had already shown this section's scraps on screen when the scripts took over. */
  readonly shownEarly: boolean;
  readonly phase: SettlePhase;
  /** App state's answer to "should this animation play?". */
  readonly shouldPlay: boolean;
  readonly reducedMotion: boolean;
}

export function settleState(input: SettleInputs): SettleState {
  if (input.hydrating) return 'pending';
  if (input.shownEarly) return 'done';
  if (input.phase === 'finished') return 'done';
  if (input.phase === 'playing') return 'play';
  if (!input.shouldPlay || input.reducedMotion) return 'done';
  return 'waiting';
}
