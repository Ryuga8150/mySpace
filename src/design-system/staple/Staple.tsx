import styles from './staple.module.scss';

/**
 * A staple (design-system.md §7.2). It MEANS "shipped / final cut" (§8, D-077); the record says so itself with
 * its "Final cut" status label. Decoration only: hidden from screen readers, removed in tidy mode.
 */
export interface StapleProps {
  readonly className?: string;
}

export function Staple({ className }: StapleProps) {
  const classes = className === undefined ? styles.staple : `${styles.staple} ${className}`;
  return <div className={classes} aria-hidden="true" />;
}
