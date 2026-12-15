import type { SiteInfo } from '@/contract/published/index.ts';
import { ExternalLink } from '../../_shared/external-link/index.ts';

const CONTACT_LABELS = [
  ['email', 'Email'],
  ['linkedin', 'LinkedIn'],
  ['github', 'GitHub'],
  ['leetcode', 'LeetCode'],
] as const;

/** The contact links (FR-GLB-04): in the footer of every page and on Home. */
export function ContactLinks({
  contact,
  label: listLabel = 'Contact links',
}: Readonly<{ contact: SiteInfo['contact']; label?: string }>) {
  return (
    <ul aria-label={listLabel}>
      {CONTACT_LABELS.map(([key, label]) => (
        <li key={key}>
          <ExternalLink href={contact[key]}>{label}</ExternalLink>
        </li>
      ))}
    </ul>
  );
}
