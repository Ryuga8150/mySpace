import type { SiteInfo } from '@/contract/published/index.ts';
import { Chip } from '@/design-system/chip/index.ts';
import styles from './contact-links.module.scss';

const CONTACT_LABELS = [
  ['email', 'Email'],
  ['linkedin', 'LinkedIn'],
  ['github', 'GitHub'],
  ['leetcode', 'LeetCode'],
] as const;

/** The contact links (FR-GLB-04) as chips: in the footer of every page and on Home. */
export function ContactLinks({
  contact,
  label: listLabel = 'Contact links',
}: Readonly<{ contact: SiteInfo['contact']; label?: string }>) {
  return (
    // `role="list"` is explicit on purpose: WebKit stops announcing a list as a list when `list-style: none` is set.
    <ul aria-label={listLabel} className={styles.list} role="list">
      {CONTACT_LABELS.map(([key, label]) => (
        <li key={key}>
          {/* An address on another site gets the safe `rel`; a `mailto:` address is not a site. */}
          <Chip href={contact[key]} external={/^https:/i.test(contact[key])}>
            {label}
          </Chip>
        </li>
      ))}
    </ul>
  );
}
