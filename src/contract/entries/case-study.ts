import { z } from 'zod';
import { photoRulesWhenPublished } from '../media/url-rules';
import { photoSchema, photoUrlSchema } from '../media/photo';
import { blockTempWhenPublic } from '../shared/temp-rule';
import { tag } from '../rules/tag';
import { collectionFields, tempField } from '../shared/collections';
import { dateRangeSchema } from '../shared/dates';
import { idSchema, publishStateSchema, textSchema } from '../shared/primitives';

const diagramMessage = tag('STRUCT-DIAGRAM-DESCRIPTION', 'A diagram needs a text description.');

/** A redrawn diagram: an image reference with its required text description (§4.3). */
export const diagramSchema = z.strictObject({
  url: photoUrlSchema,
  description: z.string({ error: diagramMessage }).min(1, { error: diagramMessage }),
});

/**
 * Case study (content-model.md §4.2 and §4.3). Title, summary (the TL;DR), optional date range and cover.
 * The prose fields come from the file's headings. Not used: track, place.
 */
const caseStudyBase = z.strictObject({
  type: z.literal('case-study'),
  id: idSchema,
  title: textSchema,
  summary: textSchema,
  date: dateRangeSchema.optional(),
  state: publishStateSchema,
  cover: photoSchema.optional(),
  /** The ID of the role it belongs to. */
  role: idSchema,
  /** One line, shown first (result-first). */
  outcome: textSchema,
  problem: textSchema,
  myPart: textSchema,
  constraints: textSchema,
  outcomeDetail: textSchema,
  whatIdDoDifferently: textSchema,
  diagram: diagramSchema.optional(),
  /** Adds the case study to the NFR-CONT-02 checklist. */
  confidential: z.boolean().default(false),
  ...collectionFields,
  ...tempField,
});

export const caseStudySchema = photoRulesWhenPublished(
  blockTempWhenPublic(caseStudyBase, (study) => study.state === 'published'),
  (study) => study.state === 'published',
  (study) => [{ path: ['cover'], photo: study.cover }],
  (study) => [{ path: ['diagram', 'url'], url: study.diagram?.url }],
);

export type CaseStudy = z.output<typeof caseStudySchema>;
