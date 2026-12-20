import styles from './texture.module.scss';

/**
 * The paper and grid textures (design-system.md §7.2 and §11, D-080). Decoration: hidden from screen readers,
 * and removed in tidy mode, which leaves the plain `paper` colour (D-078).
 *
 *   paper  the one small repeating grain image. It is made in this repository: a 120 px tile of fractal noise
 *          written as an inline SVG filter in the stylesheet, about 400 bytes, so nothing is downloaded and
 *          no image file ships.
 *   grid   graph-paper lines, drawn in code with two gradients in the `grid` role.
 *
 * Each fills its container and sits BEHIND the container's content (z-index -1), so the container needs its
 * own stacking context, for example `isolation: isolate`, or the texture falls behind the page. They are
 * stackable: a page background can use both.
 */
export type TextureVariant = 'paper' | 'grid';

export interface TextureProps {
  readonly variant: TextureVariant;
  readonly className?: string;
}

export function Texture({ variant, className }: TextureProps) {
  const classes = [styles.texture, styles[variant], className].filter(Boolean).join(' ');
  return <div className={classes} data-texture={variant} aria-hidden="true" />;
}
