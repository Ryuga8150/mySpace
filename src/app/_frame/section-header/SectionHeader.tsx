import styles from './section-header.module.scss';

/**
 * A section's headline and intro (FR-GLB-01 and the page copy): the page's `<h1>` in the editorial face, with its
 * intro under it. Each section view places one at the top of its page (T7); it takes the two plain strings and
 * knows nothing about which section it is in.
 *
 * It is a plain `div`, not a `header`, so the frame's header stays the only banner landmark. It renders no
 * decoration, so it is the same in tidy mode apart from the stylesheet's own tidy rules.
 */
export function SectionHeader({
  headline,
  intro,
}: Readonly<{ headline: string; intro?: string | undefined }>) {
  return (
    <div className={styles.section}>
      <h1 className={styles.headline}>{headline}</h1>
      {intro !== undefined && intro !== '' && <p className={styles.intro}>{intro}</p>}
    </div>
  );
}
