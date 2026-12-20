'use client';

import { useEffect, useState } from 'react';
import { CLOCK_PLACEHOLDER, formatIst } from '../format-ist.ts';
import styles from './clock.module.scss';

/**
 * The footer clock (FR-GLB-06): Asia/Kolkata time as `HH:MM:SS IST`, updated once a second.
 *
 * - The server, and the first client render, both print the same placeholder, so hydration never mismatches.
 *   The real time arrives after mount, into a slot of fixed width (tabular digits), so nothing shifts.
 * - It is not a live region and has no timer role: a screen reader reads it where the reader is, and never
 *   announces it again as it changes.
 * - It uses the visitor's own clock only: no network, no tracking.
 * - Each tick is scheduled for the next whole second, so the seconds do not drift.
 */
export function Clock() {
  const [text, setText] = useState(CLOCK_PLACEHOLDER);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = new Date();
      setText(formatIst(now));
      timer = setTimeout(tick, 1000 - (now.getTime() % 1000));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  return (
    <span className={styles.clock} data-clock="">
      {text}
    </span>
  );
}
