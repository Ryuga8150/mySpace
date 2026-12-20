import type { SiteInfo } from '@/contract/published/index.ts';
import { SiteLink } from '../../_shared/site-link/index.ts';
import { ResumeLink } from '../resume-link/index.ts';
import { TABS } from '../tab-labels.ts';
import { Tabs } from '../tabs/index.ts';
import { TidyToggle } from '../tidy-toggle/index.ts';
import styles from './site-header.module.scss';

/**
 * The header on every page (FR-GLB-01 to 03): the owner's name (a link to Home, not a heading: the page's own
 * `<h1>` is the first heading), the résumé link, the tidy toggle and the five tabs.
 */
export function SiteHeader({
  site,
}: Readonly<{ site: Pick<SiteInfo, 'ownerName' | 'resumeUrl'> }>) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.bar}>
          <p className={styles.name}>
            <SiteLink href="/">{site.ownerName}</SiteLink>
          </p>
          <div className={styles.actions}>
            <ResumeLink href={site.resumeUrl} />
            <TidyToggle />
          </div>
        </div>
        <Tabs tabs={TABS} />
      </div>
    </header>
  );
}
