import styles from './sticky-note.module.scss';

/**
 * A sticky-note backing (design-system.md §7.2): the coloured paper behind a goal. It MEANS "goal" (§8,
 * D-077), and the ticket's own text carries the goal. This is only the backing: no text goes on it from
 * here, and it is hidden from screen readers and removed in tidy mode.
 *
 * Red text must never sit on this yellow (4.4:1, D-071); ink on it is 11.6:1.
 */
export interface StickyNoteProps {
  readonly className?: string;
}

export function StickyNote({ className }: StickyNoteProps) {
  const classes = className === undefined ? styles.note : `${styles.note} ${className}`;
  return <div className={classes} aria-hidden="true" />;
}
