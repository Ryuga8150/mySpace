import type { CSSProperties } from 'react';
import { SECTION_IDS, type NotFoundPage, type Sections } from '@/contract/published/index.ts';
import { Tape } from '@/design-system/tape/index.ts';
import { SectionHeader } from '../../_frame/section-header/index.ts';
import { TAB_LABELS } from '../../_frame/tab-labels.ts';
import { SiteLink } from '../../_shared/site-link/index.ts';
import styles from './not-found-view.module.scss';

/**
 * The 404 view: its copy, with links to Home and every section (FR-GLB-09). The links sit on a taped note and
 * wear their tab's colour, so the way back looks like the tabs above. The tape is decoration (hidden from
 * screen readers, removed in tidy mode); the links are the record.
 */
export function NotFoundView({
  page,
  sections,
}: Readonly<{ page: NotFoundPage; sections: Sections }>) {
  return (
    <>
      <SectionHeader headline={page.headline} intro={page.intro} />
      <div className={styles.note}>
        <Tape className={styles.tape} />
        {/* `role="list"` is explicit on purpose: WebKit stops announcing a list as a list when `list-style: none` is set. */}
        <ul className={styles.list} role="list" aria-label="Where to go">
          {SECTION_IDS.map((id) => (
            <li key={id} style={{ '--tab': `var(--tab-${id})` } as CSSProperties}>
              <SiteLink href={sections[id].path}>{TAB_LABELS[id]}</SiteLink>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
