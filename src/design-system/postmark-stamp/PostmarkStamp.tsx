import styles from './postmark-stamp.module.scss';

/**
 * A postmark stamp (design-system.md §7.2). It MEANS "place and date" (§8, D-077), and the record carries the
 * place and the date as text of its own. The words printed in the stamp are decoration that repeats it:
 * hidden from screen readers and removed in tidy mode, so nothing is lost when it goes.
 *
 * It takes the two plain words to print. Keep them short: each is one line, cut off with an ellipsis if it
 * does not fit the ring.
 */
export interface PostmarkStampProps {
  /** The place, for example a city. Printed in capitals. */
  readonly place: string;
  /** The date, for example a year. Printed in capitals. */
  readonly date?: string;
  readonly className?: string;
}

export function PostmarkStamp({ place, date, className }: PostmarkStampProps) {
  const classes = className === undefined ? styles.stamp : `${styles.stamp} ${className}`;
  return (
    <div className={classes} aria-hidden="true">
      <span className={styles.line}>{place}</span>
      {date === undefined ? null : <span className={styles.line}>{date}</span>}
    </div>
  );
}
