import type { SiteDocument } from '@/contract/published/index.ts';
import styles from './banners.module.scss';

/**
 * The build banners (D-151). Each has a stable marker the pipeline's release verify searches for in the output
 * (T5): `data-banner="sample-data"` and `data-banner="preview"`. Neither can appear in a release.
 *
 * They sit in a named region, so they are inside a landmark and a screen reader can reach them. With neither
 * banner (a real public build) nothing is rendered, not even the region.
 */
export function Banners({ build }: Readonly<{ build: SiteDocument['build'] }>) {
  const preview = build.mode === 'preview';
  if (!build.sampleData && !preview) return null;
  return (
    <section aria-label="Build notice" className={styles.banners}>
      {build.sampleData && (
        <div data-banner="sample-data" className={styles.sample}>
          <strong>SAMPLE DATA</strong>: this site shows made-up placeholder content, not the real
          portfolio.
        </div>
      )}
      {preview && (
        <div data-banner="preview" className={styles.preview}>
          <strong>PREVIEW</strong>: a local preview that includes drafts and temporary content. It
          is never deployed.
        </div>
      )}
    </section>
  );
}
