import styles from './red-pen-mark.module.scss';

/**
 * A red-pen MARK (design-system.md §7.3, D-076): a circle, underline, arrow or strike drawn over a record.
 * It is decoration. It is not the red-pen ASIDE, which is the owner's written comment and is content (see
 * red-pen-aside/). Marks mean only "emphasis" (§8) and are hidden from screen readers and removed in tidy
 * mode, so the thing they point at must be understandable without them.
 *
 * It fills the box it is put in; the scrap layer, or the caller, sizes and places that box. `data-mark`
 * names the variant, for the styles that animate it. The circle is for short phrases: its ends taper, so it
 * crosses the first and last letters of a long one (the numbers are in red-pen-mark.module.scss).
 *
 * Why the stroke is in the stylesheet and not an inline <svg>: the publish check refuses any page text that
 * looks like a phone number (D-010), and SVG coordinates ("0 0 200 60", "30 56 2 44 6 28 10 14") are runs of
 * digits that look exactly like one. The shapes live in the stylesheet as a mask, which that check does not
 * read, so the markup holds no numbers at all.
 */
export type RedPenMarkVariant = 'circle' | 'underline' | 'arrow' | 'strike';

export interface RedPenMarkProps {
  readonly variant: RedPenMarkVariant;
  readonly className?: string;
}

export function RedPenMark({ variant, className }: RedPenMarkProps) {
  const classes = className === undefined ? styles.mark : `${styles.mark} ${className}`;
  return <span className={classes} data-mark={variant} aria-hidden="true" />;
}
