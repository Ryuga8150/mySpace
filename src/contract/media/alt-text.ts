import type { z } from 'zod';
import { ruleCheckEach } from '../shared/check.ts';
import type { Photo } from './photo.ts';

/** A photo in a record, with where it sits (for example `['photos', 0]`). */
export interface PhotoAt {
  readonly path: readonly (string | number)[];
  readonly photo: Photo | undefined;
}

/** True when a photo has alt text, or is marked decorative. */
export function hasAltOrIsDecorative(photo: Photo): boolean {
  return photo.decorative || (photo.alt !== undefined && photo.alt.trim().length > 0);
}

/**
 * SAFE-ALT-TEXT (content-model.md §7): a non-decorative **published** image has no alt text. A draft may
 * leave alt text out. `isPublished` says whether the record is part of the published site: a published
 * entry (a nested build-log entry by its own state), or any block (blocks are always published).
 * `photosOf` lists the record's own photos; nested records check their own.
 */
export function altTextWhenPublished<T extends z.ZodType>(
  schema: T,
  isPublished: (value: z.output<T>) => boolean,
  photosOf: (value: z.output<T>) => readonly PhotoAt[],
): T {
  return ruleCheckEach(
    schema,
    'SAFE-ALT-TEXT',
    'A published photo needs alt text unless it is marked decorative.',
    (value) =>
      !isPublished(value)
        ? []
        : photosOf(value)
            .filter(({ photo }) => photo !== undefined && !hasAltOrIsDecorative(photo))
            .map(({ path }) => [...path, 'alt']),
  );
}
