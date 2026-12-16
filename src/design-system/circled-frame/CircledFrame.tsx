import styles from './circled-frame.module.scss';

/**
 * A circled frame (design-system.md §7.2): a hand-drawn red ring around a record. It MEANS "favourite" (§8,
 * D-077); the record says so with a "Favourite" status label. Decoration: hidden from screen readers and
 * removed in tidy mode. It fills the box it is put in.
 */
export interface CircledFrameProps {
  readonly className?: string;
}

export function CircledFrame({ className }: CircledFrameProps) {
  const classes = className === undefined ? styles.frame : `${styles.frame} ${className}`;
  return <div className={classes} aria-hidden="true" />;
}
