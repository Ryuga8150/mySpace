import type { SiteInfo } from '@/contract/published/index.ts';
import { PostmarkStamp } from '@/design-system/postmark-stamp/index.ts';
import { Clock } from '../clock/index.ts';
import { ContactLinks } from '../contact-links/index.ts';
import styles from './site-footer.module.scss';

/**
 * The footer on every page (FR-GLB-06, FR-GLB-04): the owner's name, the contact chips, the local-time clock and
 * a postmark.
 *
 * - The clock and its label need the scripts, so the stylesheet hides that group without them.
 * - The postmark is decoration (it is `aria-hidden` and removed in tidy mode): the place it prints is also
 *   written out as text, in "Local time · <place>", so nothing is lost without it.
 */
export function SiteFooter({
  site,
}: Readonly<{ site: Pick<SiteInfo, 'ownerName' | 'homeLocation' | 'contact'> }>) {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.who}>
          <p className={styles.owner}>{site.ownerName}</p>
          <ContactLinks contact={site.contact} label="Footer contact links" />
        </div>
        <p className={styles.time} data-script-only="">
          <Clock />
          <span className={styles.where}>Local time · {site.homeLocation}</span>
        </p>
        <PostmarkStamp place={site.homeLocation} date="IST" className={styles.postmark} />
      </div>
    </footer>
  );
}
