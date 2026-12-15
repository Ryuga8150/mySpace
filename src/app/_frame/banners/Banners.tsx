import type { SiteDocument } from '@/contract/published/index.ts';

/**
 * The build banners (D-151). Each has a stable marker the pipeline's release verify searches for in the output
 * (T5): `data-banner="sample-data"` and `data-banner="preview"`. Neither can appear in a release.
 */
export function Banners({ build }: Readonly<{ build: SiteDocument['build'] }>) {
  return (
    <>
      {build.sampleData && (
        <div data-banner="sample-data">
          <strong>SAMPLE DATA</strong>: this site shows made-up placeholder content, not the real
          portfolio.
        </div>
      )}
      {build.mode === 'preview' && (
        <div data-banner="preview">
          <strong>PREVIEW</strong>: a local preview that includes drafts and temporary content. It
          is never deployed.
        </div>
      )}
    </>
  );
}
