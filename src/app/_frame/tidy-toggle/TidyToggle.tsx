'use client';

import { toggleTidy, useTidy } from '../../_state/index.ts';
import styles from './tidy-toggle.module.scss';

/**
 * The tidy / résumé-mode toggle (FR-GLB-02, D-078): one button that switches tidy mode on or off for this tab.
 * It holds no state of its own: App state does (`useTidy()` to read, `toggleTidy()` to flip), and App state
 * keeps `data-tidy` on `<html>` in step.
 *
 * - The name stays "Tidy mode"; the state is `aria-pressed`, which a screen reader reads as "pressed" or
 *   "not pressed". Nothing is announced on a change by us (no live region), and the name never changes
 *   with the state, so it is not announced twice.
 * - The words "on" and "off" next to the name are for the eyes. Which one shows is chosen by CSS from
 *   `data-tidy` on `<html>`, which the pre-paint script sets before the first paint: a refresh in tidy mode
 *   never flashes "off". Only `aria-pressed` follows React, so the server render is "off" and hydration
 *   never mismatches (the server snapshot of `useTidy()` is always off).
 * - Without scripts it does nothing, so the stylesheet hides it (`html:not([data-js])`).
 */
export function TidyToggle() {
  const tidy = useTidy();
  return (
    <button
      type="button"
      className={styles.toggle}
      aria-pressed={tidy}
      data-script-only=""
      onClick={() => toggleTidy()}
    >
      <span>Tidy mode</span>
      <span className={styles.off} aria-hidden="true">
        off
      </span>
      <span className={styles.on} aria-hidden="true">
        on
      </span>
    </button>
  );
}
