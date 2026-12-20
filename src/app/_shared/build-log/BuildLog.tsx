import type { BuildLogItem } from '@/contract/published/index.ts';
import { Photo } from '@/design-system/photo/index.ts';
import { RichText } from '../../_prose/rich-text/index.ts';
import { Collections } from '../collections/index.ts';
import { Heading } from '../heading/index.ts';
import { SiteLink } from '../site-link/index.ts';
import { VisuallyHidden } from '../visually-hidden/index.ts';
import { PHOTO_RATIOS } from '../format.ts';

/**
 * A project's build log, newest first (the pipeline ordered it). On the project page each entry carries its
 * anchor (`id` = the entry's ID, FR-GLB-05); elsewhere (the Workbench's featured project) the entry's address
 * is on the project page, so the entry links there instead of repeating the anchor.
 */
export function BuildLog({
  entries,
  level,
  anchored,
}: Readonly<{ entries: readonly BuildLogItem[]; level: number; anchored: boolean }>) {
  if (entries.length === 0) return <p>No build log entries yet.</p>;
  return (
    <ol>
      {entries.map((entry) => (
        <li key={entry.id} {...(anchored ? { id: entry.anchor } : {})}>
          <article>
            <Heading level={level}>{entry.title ?? entry.date}</Heading>
            <p>{entry.date}</p>
            <Heading level={level + 1}>What changed</Heading>
            <RichText nodes={entry.changed} headingBase={level + 2} />
            {entry.next !== undefined && (
              <>
                <Heading level={level + 1}>What&apos;s next</Heading>
                <RichText nodes={entry.next} headingBase={level + 2} />
              </>
            )}
            {entry.photos.map((photo, index) => (
              <Photo
                key={index}
                url={photo.url}
                alt={photo.alt}
                decorative={photo.decorative}
                caption={photo.caption}
                aspectRatio={PHOTO_RATIOS.gallery}
              />
            ))}
            <Collections
              skills={entry.skills}
              tags={entry.tags}
              links={entry.links}
              related={entry.related}
            />
            {!anchored && (
              <p>
                <SiteLink href={entry.href}>
                  Open this entry<VisuallyHidden>: {entry.title ?? entry.date}</VisuallyHidden>
                </SiteLink>
              </p>
            )}
          </article>
        </li>
      ))}
    </ol>
  );
}
