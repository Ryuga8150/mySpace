import { z } from 'zod';
import { textSchema } from '../shared/primitives.ts';
import {
  entryRefSchema,
  labelledRowSchema,
  pageMetaSchema,
  sectionCopyShape,
} from './primitives.ts';
import { tripCardSchema } from './entries.ts';
import { allUnique } from './order.ts';

/**
 * A place on the torn map, derived (D-053, FR-BW-03): the places on published trips plus the home location
 * (city or region only). `home` marks the home location; `trips` lists the trips that visited it.
 */
export const mapPlaceSchema = z.strictObject({
  name: textSchema,
  /** Absent for the home location. */
  country: textSchema.optional(),
  home: z.boolean(),
  trips: z.array(entryRefSchema),
});
export type MapPlace = z.output<typeof mapPlaceSchema>;

/** Beyond Work (FR-BW-01 to FR-BW-03): trip cards, the torn map, the pad thai ledger and the badminton score sheet. */
export const beyondWorkPageSchema = z
  .strictObject({
    meta: pageMetaSchema,
    ...sectionCopyShape,
    /** Trip cards, in display order (newest first). */
    trips: z.array(tripCardSchema),
    /** The map places (also listed as text). */
    places: z.array(mapPlaceSchema),
    padThaiLedger: z.array(labelledRowSchema).min(1),
    badmintonScoreSheet: z.array(labelledRowSchema).min(1),
  })
  .refine((page) => allUnique(page.trips.map((trip) => trip.id)), {
    error: 'A trip has one card.',
    path: ['trips'],
  });
export type BeyondWorkPage = z.output<typeof beyondWorkPageSchema>;
