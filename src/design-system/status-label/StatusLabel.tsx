import type { ReactNode } from 'react';
import styles from './status-label.module.scss';

/**
 * The status label (design-system.md §7.1 and §8, D-077): the written form of what the materials mean. Tape
 * means "Rough cut", a staple means "Final cut", a circled frame means "Favourite". The material is
 * decoration and goes in tidy mode; this label is the record's own copy of the meaning, so it stays.
 *
 * A record primitive: always read by screen readers, never hidden or restyled in tidy mode. It takes a
 * plain status, never a content entry (modules.md §4).
 *
 * The colour is a role per status, each checked against paper, card and receipt (design-system.md §3.3). The
 * words, not the colour, carry the meaning, so it also works without colour.
 */
export type Status = 'rough-cut' | 'final-cut' | 'in-progress' | 'favourite';

const WORDS: Readonly<Record<Status, string>> = {
  'rough-cut': 'Rough cut',
  'final-cut': 'Final cut',
  'in-progress': 'In progress',
  favourite: 'Favourite',
};

export interface StatusLabelProps {
  readonly status: Status;
  /** Other words for the same status, for example "Closed" for a final cut. Defaults to the status's own words. */
  readonly children?: ReactNode;
  readonly className?: string;
}

export function StatusLabel({ status, children, className }: StatusLabelProps) {
  const classes = [styles.status, styles[status], className].filter(Boolean).join(' ');
  return <span className={classes}>{children ?? WORDS[status]}</span>;
}
