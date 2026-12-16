import styles from './tape.module.scss';

/**
 * A strip of tape (design-system.md §7.2). It MEANS "in progress / rough cut" (§8, D-077), but the meaning
 * lives in the record's own "Rough cut" status label, never here: this piece is decoration, hidden from
 * screen readers and removed in tidy mode (D-076, D-078). Place it with the scrap layer.
 */
export interface TapeProps {
  readonly className?: string;
}

export function Tape({ className }: TapeProps) {
  const classes = className === undefined ? styles.tape : `${styles.tape} ${className}`;
  return <div className={classes} aria-hidden="true" />;
}
