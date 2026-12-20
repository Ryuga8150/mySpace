import styles from './film-edge.module.scss';

/**
 * A film-strip edge (design-system.md §7.2): a row of sprocket holes along the top or bottom of a record.
 * Decoration: hidden from screen readers and removed in tidy mode. It fills the width of the box it is put in.
 */
export interface FilmEdgeProps {
  readonly className?: string;
}

export function FilmEdge({ className }: FilmEdgeProps) {
  const classes = className === undefined ? styles.edge : `${styles.edge} ${className}`;
  return <div className={classes} aria-hidden="true" />;
}
