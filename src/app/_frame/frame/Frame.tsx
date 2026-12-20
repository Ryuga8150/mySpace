import type { ReactNode } from 'react';
import type { SiteDocument } from '@/contract/published/index.ts';
import { Texture } from '@/design-system/texture/index.ts';
import { Banners } from '../banners/index.ts';
import { ConsoleNote } from '../console-note/index.ts';
import { SiteFooter } from '../site-footer/index.ts';
import { SiteHeader } from '../site-header/index.ts';
import styles from './frame.module.scss';

/**
 * The frame, in the root layout so it never reloads between tabs: the skip link, the build banners, the header
 * (name, tabs, résumé link, tidy toggle), the page, and the footer (contact chips, clock, postmark).
 *
 * - The page wrapper clips sideways overflow (`overflow-x: clip`) so no scrap or placement can make the page
 *   scroll sideways, and isolates its stacking context so the paper texture can sit behind everything (the
 *   Texture's rule: its parent needs `isolation: isolate`).
 * - `<main id="main_content">` and the skip link keep their ids: Navigation relies on them. Nothing here adds a
 *   heading above the page's own `<h1>`.
 * - The note for developers prints once from the browser (the ConsoleNote renders nothing).
 */
export function Frame({
  frame,
  children,
}: Readonly<{
  frame: Pick<SiteDocument, 'build' | 'site'>;
  children: ReactNode;
}>) {
  const { build, site } = frame;
  return (
    <>
      <a href="#main_content" className={styles.skip}>
        Skip to content
      </a>
      <div className={styles.page}>
        <Texture variant="paper" />
        <Banners build={build} />
        <SiteHeader site={site} />
        <div className={styles.stage}>
          <Texture variant="grid" />
          <main id="main_content" className={styles.main}>
            {children}
          </main>
        </div>
        <SiteFooter site={site} />
      </div>
      <ConsoleNote
        links={[
          { label: 'GitHub', url: site.contact.github },
          { label: 'LinkedIn', url: site.contact.linkedin },
        ]}
      />
    </>
  );
}
