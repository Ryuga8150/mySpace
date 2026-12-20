import type { EntryRef, PublishedLink } from '@/contract/published/index.ts';
import { SiteLink } from '../site-link/index.ts';
import { ExternalLink } from '../external-link/index.ts';

/** The collections an entry carries (content-model §4.2): skills, tags, links and related entries. Each shows only when it has items. */
export function Collections({
  skills = [],
  tags = [],
  links = [],
  related = [],
}: Readonly<{
  skills?: readonly string[];
  tags?: readonly string[];
  links?: readonly PublishedLink[];
  related?: readonly EntryRef[];
}>) {
  return (
    <>
      {skills.length > 0 && (
        <p>
          Skills: <span>{skills.join(', ')}</span>
        </p>
      )}
      {tags.length > 0 && (
        <p>
          Tags: <span>{tags.join(', ')}</span>
        </p>
      )}
      {links.length > 0 && (
        <ul aria-label="Links">
          {links.map((link) => (
            <li key={`${link.label}|${link.url}`}>
              <ExternalLink href={link.url}>{link.label}</ExternalLink>
            </li>
          ))}
        </ul>
      )}
      {related.length > 0 && (
        <ul aria-label="Related">
          {related.map((ref) => (
            <li key={ref.id}>
              <SiteLink href={ref.href}>{ref.title}</SiteLink>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
