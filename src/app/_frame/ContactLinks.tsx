import type { SiteInfo } from '@/contract/published/index.ts';
import { ExternalLink } from '../_shared/links.tsx';

const CONTACT_LABELS = [
  ['email', 'Email'],
  ['linkedin', 'LinkedIn'],
  ['github', 'GitHub'],
  ['leetcode', 'LeetCode'],
] as const;

/** The contact links (FR-GLB-04): in the footer of every page and on Home. */
export function ContactLinks({ contact }: Readonly<{ contact: SiteInfo['contact'] }>) {
  return (
    <ul aria-label="Contact links">
      {CONTACT_LABELS.map(([key, label]) => (
        <li key={key}>
          <ExternalLink href={contact[key]}>{label}</ExternalLink>
        </li>
      ))}
    </ul>
  );
}
