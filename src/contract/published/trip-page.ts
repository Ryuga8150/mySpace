import { z } from 'zod';
import { textSchema } from '../shared/primitives.ts';
import { linkSchema } from '../shared/collections.ts';
import { tripCardSchema } from './entries.ts';
import { entryRefSchema, pageMetaSchema, publishedPhotoSchema } from './primitives.ts';
import { richTextSchema } from './rich-text.ts';
import { tripPath } from './addresses.ts';

/**
 * A trip's page, at `/trips/<id>` (FR-BW-01): places, dates, the short story, field-note one-liners and photos
 * with alt text. The `trip` card carries the shared fields (title, summary, dates, cover, places, tags).
 */
export const tripPageSchema = z
  .strictObject({
    meta: pageMetaSchema,
    trip: tripCardSchema,
    story: richTextSchema,
    fieldNotes: z.array(textSchema),
    photos: z.array(publishedPhotoSchema).min(1),
    skills: z.array(textSchema),
    links: z.array(linkSchema),
    related: z.array(entryRefSchema),
  })
  .refine((page) => page.meta.path === tripPath(page.trip.id), {
    error: 'A trip page lives at /trips/<id>.',
    path: ['meta', 'path'],
  });
export type TripPage = z.output<typeof tripPageSchema>;
