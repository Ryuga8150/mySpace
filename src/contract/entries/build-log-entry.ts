import { z } from 'zod';
import { photoRulesWhenPublished } from '../media/url-rules';
import { photoSchema } from '../media/photo';
import { blockTempWhenPublic } from '../shared/temp-rule';
import { collectionFields, tempField } from '../shared/collections';
import { dayDateSchema } from '../shared/dates';
import { idSchema, publishStateSchema, textSchema } from '../shared/primitives';

/**
 * Build-log entry (content-model.md §4.3). Lives inside its project's file (D-049), with its own ID and
 * publish state. Not used: summary, track, cover, place.
 */
export const buildLogEntryShape = {
  type: z.literal('build-log-entry'),
  id: idSchema,
  title: textSchema.optional(),
  date: dayDateSchema,
  state: publishStateSchema,
  /** What changed (prose section "What changed"). */
  changed: textSchema,
  /** What's next (prose section "What's next"). */
  next: textSchema.optional(),
  /** Photos attached to this entry. */
  photos: z.array(photoSchema).default([]),
  ...collectionFields,
  ...tempField,
};

const isPublished = (entry: { state: string }) => entry.state === 'published';

export const buildLogEntrySchema = photoRulesWhenPublished(
  blockTempWhenPublic(z.strictObject(buildLogEntryShape), isPublished),
  isPublished,
  (entry) => entry.photos.map((photo, index) => ({ path: ['photos', index], photo })),
);

export type BuildLogEntry = z.output<typeof buildLogEntrySchema>;
