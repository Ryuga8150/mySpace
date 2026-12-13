import { z } from 'zod';
import { blockTempWhenPublic } from '../shared/temp-rule';
import { collectionFields, tempField } from '../shared/collections';
import { dateValueSchema } from '../shared/dates';
import { idSchema, publishStateSchema, textSchema, trackSchema } from '../shared/primitives';

/**
 * Moment (content-model.md §4.2 and §4.3): a minimal entry. The date is a single point and the track is
 * chosen (life, or any track). Not used: cover.
 */
export const momentSchema = blockTempWhenPublic(
  z.strictObject({
    type: z.literal('moment'),
    id: idSchema,
    title: textSchema,
    summary: textSchema,
    date: dateValueSchema,
    state: publishStateSchema,
    track: trackSchema,
    place: textSchema.optional(),
    ...collectionFields,
    ...tempField,
  }),
  (moment) => moment.state === 'published',
);

export type Moment = z.output<typeof momentSchema>;
