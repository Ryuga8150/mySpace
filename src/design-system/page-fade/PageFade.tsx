import type { ReactNode } from 'react';
import styles from './page-fade.module.scss';

/**
 * The page-navigation fade (D-079, FR-GLB-11): page content fades in over `--fast` (150 ms) when the visitor
 * moves to another page. It is the only decorative motion applied to record content, so it is opacity only (no
 * layout shift) and it is off under reduced motion.
 *
 * It takes a plain number. `0` means "no fade", which is what the first load must be (a fade there would delay
 * the largest contentful paint). Every step above 0 restarts the fade: the odd steps use one animation and the
 * even steps another, because changing the animation's name is what makes the browser start it again, and that
 * restarts it without remounting anything (the frame must not remount).
 *
 * WHEN a step happens is the app's fade-on-navigation behaviour's job, not this component's.
 */
export interface PageFadeProps {
  /** 0 for none; each increase plays the fade once. */
  readonly step: number;
  readonly children?: ReactNode;
}

export function PageFade({ step, children }: PageFadeProps) {
  const which = step <= 0 ? undefined : step % 2 === 1 ? 'a' : 'b';
  return (
    <div className={styles.page} data-fade={which}>
      {children}
    </div>
  );
}
