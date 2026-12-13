import { z } from 'zod';
import { photoRulesWhenPublished } from '../media/url-rules.ts';
import { photoSchema } from '../media/photo.ts';
import { ruleCheck } from '../shared/check.ts';
import { blockTempWhenPublic } from '../shared/temp-rule.ts';
import { collectionFields, tempField } from '../shared/collections.ts';
import { dateOrRangeSchema } from '../shared/dates.ts';
import { idSchema, publishStateSchema, textSchema } from '../shared/primitives.ts';
import { buildLogEntrySchema } from './build-log-entry.ts';

export const PROJECT_STATUSES = ['final-cut', 'rough-cut', 'test-footage', 'drawer'] as const;
export const projectStatusSchema = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.output<typeof projectStatusSchema>;

const projectBase = z.strictObject({
  type: z.literal('project'),
  id: idSchema,
  title: textSchema,
  summary: textSchema,
  date: dateOrRangeSchema,
  state: publishStateSchema,
  track: z.literal('builds').default('builds'),
  cover: photoSchema.optional(),
  status: projectStatusSchema,
  whyIBuiltIt: textSchema,
  lessons: textSchema,
  photos: z.array(photoSchema).default([]),
  /** Percent, rough cut only. */
  progress: z.number().int().min(0).max(100).optional(),
  /** Drawer only, when meaningful. */
  causeOfDeath: textSchema.optional(),
  builtWhileLearning: z.boolean().default(false),
  /** The "added" note: what was added beyond the course. Required when `builtWhileLearning` is set. */
  addedNote: textSchema.optional(),
  featured: z.boolean().default(false),
  buildLog: z.array(buildLogEntrySchema).default([]),
  ...collectionFields,
  ...tempField,
});

/**
 * Project (content-model.md §4.2 and §4.3). Track is fixed to builds. The project's skills are its
 * stack. Not used: place. Whether exactly one published project is featured is a whole-site rule.
 */
export const projectSchema = photoRulesWhenPublished(
  blockTempWhenPublic(
    ruleCheck(
      ruleCheck(
        ruleCheck(
          projectBase,
          'STRUCT-PROJECT-LEARNING-NOTE',
          'A project built while learning needs an "added" note.',
          (project) => !project.builtWhileLearning || project.addedNote !== undefined,
          ['addedNote'],
        ),
        'STRUCT-PROJECT-PROGRESS-STATUS',
        'Progress is only used for a rough cut.',
        (project) => project.progress === undefined || project.status === 'rough-cut',
        ['progress'],
      ),
      'STRUCT-NOT-USED-FIELD',
      'Cause of death is only used for a project in the drawer.',
      (project) => project.causeOfDeath === undefined || project.status === 'drawer',
      ['causeOfDeath'],
    ),
    (project) => project.state === 'published',
  ),
  (project) => project.state === 'published',
  (project) => [
    { path: ['cover'], photo: project.cover },
    ...project.photos.map((photo, index) => ({ path: ['photos', index], photo })),
  ],
);

export type Project = z.output<typeof projectSchema>;
