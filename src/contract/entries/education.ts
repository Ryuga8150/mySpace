import { z } from 'zod';
import { blockTempWhenPublic } from '../shared/temp-rule';
import { collectionFields, tempField } from '../shared/collections';
import { dateRangeSchema } from '../shared/dates';
import { idSchema, publishStateSchema, textSchema } from '../shared/primitives';

/** One highlight: a short item with an optional link to an entry. */
export const highlightSchema = z.strictObject({ text: textSchema, entry: idSchema.optional() });

/**
 * Education (content-model.md §4.2 and §4.3). Title is the degree. Track is fixed to school.
 * Not used: cover.
 */
export const educationSchema = blockTempWhenPublic(
  z.strictObject({
    type: z.literal('education'),
    id: idSchema,
    title: textSchema,
    summary: textSchema.optional(),
    date: dateRangeSchema,
    state: publishStateSchema,
    track: z.literal('school').default('school'),
    place: textSchema.optional(),
    institution: textSchema,
    cgpa: textSchema.optional(),
    highlights: z.array(highlightSchema).min(1),
    ...collectionFields,
    ...tempField,
  }),
  (education) => education.state === 'published',
);

export type Education = z.output<typeof educationSchema>;
