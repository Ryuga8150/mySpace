import type { CSSProperties } from 'react';
import styles from './photo.module.scss';

/**
 * The one component every photo slot renders through (D-080, D-152).
 *
 * It takes plain values only: never a content entry, and nothing from the content contract
 * (modules.md §3: the design system depends on tokens only). The page that uses it picks the values out of
 * its entry (`url`, `alt`, `decorative`, `caption`).
 *
 * - A plain `<img>` inside a fixed-shape slot: CSS `aspect-ratio` plus `object-fit: cover`, so the space
 *   is reserved before the photo loads and there are no width or height fields in content (D-080).
 *   No `next/image`, no loader, no `srcset`: mySpace never fetches or processes media (D-152, D-135).
 * - Lazy by default (`loading="lazy"`, `decoding="async"`). `priority` is for the one photo that is the
 *   page's main image (the hero): it loads eagerly with high fetch priority.
 * - Decorative photos get `alt=""` (nothing else is added, so assistive technology skips them).
 * - A photo that is not decorative and has no alt text is a draft state (published content can't reach it:
 *   SAFE-ALT-TEXT). It renders `alt=""` plus `data-missing-alt`, so preview tooling can spot it.
 * - Defence in depth: the content rules already reject a published photo that is not an https address
 *   (MEDIA-URL-HTTPS), but if one gets here anyway the slot renders empty, with no `<img>` and no request,
 *   and the alt text is kept on the empty slot for assistive technology.
 */
export interface PhotoProps {
  /** The external address of the image. Rendered only when it is an https address. */
  readonly url: string;
  /** Alt text. Ignored when `decorative`. A published photo always has it or is decorative. */
  readonly alt?: string;
  /** Purely decorative: rendered with an empty alt. */
  readonly decorative?: boolean;
  /** Shown under the photo in a `<figcaption>`. */
  readonly caption?: string;
  /** The page's main image: eager and high priority, instead of lazy. */
  readonly priority?: boolean;
  /** The shape of the slot as a CSS aspect-ratio value, for example `4 / 3`. Default `4 / 3`. */
  readonly aspectRatio?: string;
  /** For the slot's own placement and styling by the caller. */
  readonly className?: string;
}

export const DEFAULT_ASPECT_RATIO = '4 / 3';

/**
 * True for an absolute `https:` address with no user name or password and no whitespace around it.
 * The only kind this renders.
 */
export function isRenderableUrl(url: string): boolean {
  if (url !== url.trim()) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.username === '' && parsed.password === '';
  } catch {
    return false;
  }
}

export function Photo({
  url,
  alt,
  decorative = false,
  caption,
  priority = false,
  aspectRatio = DEFAULT_ASPECT_RATIO,
  className,
}: PhotoProps) {
  const label = decorative ? '' : (alt ?? '');
  const missingAlt = !decorative && label.trim() === '';
  const missingAltMark = missingAlt ? { 'data-missing-alt': 'true' } : {};
  const slotStyle = { '--photo-aspect': aspectRatio } as CSSProperties;
  const slot = isRenderableUrl(url) ? (
    <div className={styles.slot} style={slotStyle}>
      {/* A plain <img> on purpose: no next/image, no loader (D-152). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.image}
        src={url}
        alt={missingAlt ? '' : label}
        {...missingAltMark}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
      />
    </div>
  ) : (
    <div
      className={styles.slot}
      style={slotStyle}
      {...(missingAlt || decorative ? {} : { role: 'img', 'aria-label': label })}
      {...missingAltMark}
    />
  );
  const classes = className === undefined ? styles.photo : `${styles.photo} ${className}`;
  if (caption === undefined) return <div className={classes}>{slot}</div>;
  return (
    <figure className={classes}>
      {slot}
      <figcaption className={styles.caption}>{caption}</figcaption>
    </figure>
  );
}
