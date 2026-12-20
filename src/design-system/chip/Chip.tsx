import type { ReactNode } from 'react';
import styles from './chip.module.scss';

/**
 * A chip: a small tag, such as a technology or a contact link (design-system.md §7.1). A record primitive,
 * always read and always kept in tidy mode. With an address it is a link; without one it is plain text.
 *
 * It takes plain values only. How a link behaves (opening in the same tab, the "external" warning) is the
 * link component's concern in the app, not this one's; `external` only adds the safe `rel` for an address on
 * another site.
 */
export interface ChipProps {
  readonly children: ReactNode;
  /** Makes the chip a link. */
  readonly href?: string;
  /** The address is on another site: adds `rel="noopener noreferrer"`. */
  readonly external?: boolean;
  readonly className?: string;
}

export function Chip({ children, href, external = false, className }: ChipProps) {
  const classes = className === undefined ? styles.chip : `${styles.chip} ${className}`;
  if (href === undefined) return <span className={classes}>{children}</span>;
  return (
    <a className={classes} href={href} {...(external ? { rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}
