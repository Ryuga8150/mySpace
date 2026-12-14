import { z } from 'zod';
import { textSchema } from '../shared/primitives.ts';
import { exhibitEntrySchema, teaserItemSchema } from './entries.ts';
import { allUnique } from './order.ts';
import { pageMetaSchema, publishedPhotoSchema, sectionCopyShape } from './primitives.ts';

/**
 * Home (FR-HOME-01 to FR-HOME-05). Hero, three exhibits, the timeline teaser and the Now receipt. The contact
 * links are site-level (`site.contact`).
 */

/**
 * The hero sub-line, derived (D-053): name from Site settings; role, company and place from the published
 * role whose range ends in "now". If there is no such role, `role` and `company` are left out. The text is
 * kept in parts so the app decides the separators (name · role · company · city).
 */
export const heroSubLineSchema = z.strictObject({
  name: textSchema,
  role: textSchema.optional(),
  company: textSchema.optional(),
  place: textSchema.optional(),
});

export const heroSchema = z.strictObject({
  identityLine: textSchema,
  photo: publishedPhotoSchema,
  subLine: heroSubLineSchema,
});

/** One exhibit (Exhibits A to C): its own headline and key-result phrase, plus the linked entry's shared fields. */
export const exhibitSchema = z.strictObject({
  headline: textSchema,
  /** The phrase the red-pen circle marks (FR-HOME-03). It appears inside the headline or entry text as authored. */
  keyResult: textSchema,
  entry: exhibitEntrySchema,
});

export const homePageSchema = z
  .strictObject({
    meta: pageMetaSchema,
    ...sectionCopyShape,
    hero: heroSchema,
    /** A work outcome (A), a project (B) and an academic highlight (C). */
    exhibits: z.strictObject({
      work: exhibitSchema,
      project: exhibitSchema,
      academic: exhibitSchema,
    }),
    /** Up to three of the most recent published Timeline entries, newest first, following the Timeline's order (D-098). */
    teaser: z.array(teaserItemSchema).max(3),
    /** The Now receipt: labelled lines (building, learning, next trip, playing or eating). */
    now: z.array(z.strictObject({ label: textSchema, text: textSchema })).min(1),
  })
  .refine((page) => allUnique(page.teaser.map((item) => item.id)), {
    error: 'An entry appears once in the teaser.',
    path: ['teaser'],
  });
export type HomePage = z.output<typeof homePageSchema>;
export type Exhibit = z.output<typeof exhibitSchema>;
