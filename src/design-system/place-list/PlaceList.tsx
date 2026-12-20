import styles from './place-list.module.scss';

/**
 * The place list (design-system.md §7.1): the places a trip or an entry touches, in the order given, as a
 * real list. A record primitive, always read and kept in tidy mode.
 *
 * It renders nothing for an empty list (an empty `<ul>` is a trap for screen reader users). The dots between
 * the places are drawn by the stylesheet and carry no text.
 */
export interface PlaceListProps {
  readonly places: readonly string[];
  /** A name for the list, read by assistive technology, for example "Places visited". */
  readonly label?: string;
  readonly className?: string;
}

export function PlaceList({ places, label, className }: PlaceListProps) {
  if (places.length === 0) return null;
  const classes = className === undefined ? styles.list : `${styles.list} ${className}`;
  return (
    // `role="list"` is explicit on purpose: WebKit stops announcing a list as a list when `list-style: none`
    // is set (as the stylesheet does), so the role puts the semantics back.
    <ul className={classes} role="list" {...(label === undefined ? {} : { 'aria-label': label })}>
      {places.map((place, index) => (
        <li key={`${index}:${place}`} className={styles.place}>
          {place}
        </li>
      ))}
    </ul>
  );
}
