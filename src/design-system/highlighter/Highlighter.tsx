import type { ReactNode } from 'react';
import styles from './highlighter.module.scss';

/**
 * The highlighter (design-system.md §7.2, §8, D-077): it MEANS "key result", so the result is also
 * emphasised in the text itself. The words are `<strong>`, which stays when the yellow goes in tidy mode.
 *
 * This is the one scrap piece that wraps real text, so it is not `aria-hidden` (that would hide the words).
 * Only the yellow band is decoration: it is a CSS background of the `<strong>`, which adds nothing for a
 * screen reader to read and is removed in tidy mode. The yellow is only ever behind ink text (D-071).
 */
export interface HighlighterProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function Highlighter({ children, className }: HighlighterProps) {
  const classes = className === undefined ? styles.highlight : `${styles.highlight} ${className}`;
  return <strong className={classes}>{children}</strong>;
}
