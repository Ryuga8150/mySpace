import { z } from 'zod';
import { photoRulesWhenPublished } from '../media/url-rules.ts';
import { photoSchema } from '../media/photo.ts';
import { blockTempWhenPublic } from '../shared/temp-rule.ts';
import { collectionFields, tempField } from '../shared/collections.ts';
import { dateRangeSchema } from '../shared/dates.ts';
import { idSchema, publishStateSchema, textSchema } from '../shared/primitives.ts';

/** A place on a trip, at city level. */
export const placeSchema = z.strictObject({ name: textSchema, country: textSchema });

/**
 * Trip (content-model.md §4.2 and §4.3). The shared date range is the trip date. Track is fixed to
 * travel. Not used: `place` (a trip uses its places list), and there is no film field in v1.
 */
const tripBase = z.strictObject({
  type: z.literal('trip'),
  id: idSchema,
  title: textSchema,
  summary: textSchema,
  date: dateRangeSchema,
  state: publishStateSchema,
  track: z.literal('travel').default('travel'),
  cover: photoSchema,
  places: z.array(placeSchema).min(1),
  /** The short story (prose section "Story"). */
  story: textSchema,
  fieldNotes: z.array(textSchema).default([]),
  photos: z.array(photoSchema).min(1),
  ...collectionFields,
  ...tempField,
});

export const tripSchema = photoRulesWhenPublished(
  blockTempWhenPublic(tripBase, (trip) => trip.state === 'published'),
  (trip) => trip.state === 'published',
  (trip) => [
    { path: ['cover'], photo: trip.cover },
    ...trip.photos.map((photo, index) => ({ path: ['photos', index], photo })),
  ],
);

export type Trip = z.output<typeof tripSchema>;
