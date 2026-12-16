import styles from './doodle.module.scss';

/**
 * A doodle (design-system.md §7.2): a small pen scribble in the margin. Pure decoration: hidden from screen
 * readers and removed in tidy mode. Each is one small path in the stylesheet (D-080), drawn as a mask, so the
 * markup holds no coordinates: the publish check refuses page text that looks like a phone number, and SVG
 * numbers do (see red-pen-mark/).
 */
export type DoodleVariant = 'squiggle' | 'star' | 'loop';

export interface DoodleProps {
  readonly variant?: DoodleVariant;
  readonly className?: string;
}

export function Doodle({ variant = 'squiggle', className }: DoodleProps) {
  const classes = className === undefined ? styles.doodle : `${styles.doodle} ${className}`;
  return <span className={classes} data-doodle={variant} aria-hidden="true" />;
}
