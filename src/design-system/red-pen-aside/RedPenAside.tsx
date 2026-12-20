import type { ReactNode } from 'react';
import styles from './red-pen-aside.module.scss';

/**
 * The red-pen aside (design-system.md §7.3, D-076): the owner's written comment. It is CONTENT, not a
 * scrap: screen readers read it, it meets AA contrast (red-pen on paper 5.1:1, on card 5.5:1, §3.3), it is
 * never smaller than 20 px, and tidy mode keeps every word, switching only the handwriting to the body font
 * (D-078). Do not put it on the highlighter or a sticky note: red on that yellow fails (4.4:1, D-071).
 *
 * The red-pen MARKS (circle, underline, arrow, strike) are the decoration; see red-pen-mark/.
 */
export interface RedPenAsideProps {
  readonly children: ReactNode;
  /** The element to render: a paragraph, or inline text inside a sentence. Default `p`. */
  readonly as?: 'p' | 'span' | 'div';
  readonly className?: string;
}

export function RedPenAside({ children, as: Tag = 'p', className }: RedPenAsideProps) {
  const classes = className === undefined ? styles.aside : `${styles.aside} ${className}`;
  return <Tag className={classes}>{children}</Tag>;
}
