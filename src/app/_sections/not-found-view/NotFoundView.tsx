import { SECTION_IDS, type NotFoundPage, type Sections } from '@/contract/published/index.ts';
import { TAB_LABELS } from '../../_frame/tab-labels.ts';
import { SiteLink } from '../../_shared/site-link/index.ts';

/** The 404 view: its copy, with links to Home and every section (FR-GLB-09). */
export function NotFoundView({
  page,
  sections,
}: Readonly<{ page: NotFoundPage; sections: Sections }>) {
  return (
    <>
      <h1>{page.headline}</h1>
      <p>{page.intro}</p>
      <ul aria-label="Where to go">
        {SECTION_IDS.map((id) => (
          <li key={id}>
            <SiteLink href={sections[id].path}>{TAB_LABELS[id]}</SiteLink>
          </li>
        ))}
      </ul>
    </>
  );
}
