import { z } from 'zod';
import { blockTempWhenPublic } from '../shared/temp-rule.ts';
import { collectionFields, tempField } from '../shared/collections.ts';
import { dateRangeSchema } from '../shared/dates.ts';
import { idSchema, publishStateSchema, textSchema } from '../shared/primitives.ts';

/**
 * Role (content-model.md §4.2 and §4.3). Title is the job title, summary the context line, place the
 * location. Track is fixed to work. Not used: cover.
 */
export const roleSchema = blockTempWhenPublic(
  z.strictObject({
    type: z.literal('role'),
    id: idSchema,
    title: textSchema,
    summary: textSchema,
    date: dateRangeSchema,
    state: publishStateSchema,
    track: z.literal('work').default('work'),
    place: textSchema,
    company: textSchema,
    /** Case study IDs, in order. */
    caseStudies: z.array(idSchema).default([]),
    ...collectionFields,
    ...tempField,
  }),
  (role) => role.state === 'published',
);

export type Role = z.output<typeof roleSchema>;
