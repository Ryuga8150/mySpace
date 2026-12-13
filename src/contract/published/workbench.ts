import { z } from 'zod';
import { PROJECT_STATUSES, projectStatusSchema } from '../entries/project.ts';
import { buildLogItemSchema, projectCardSchema } from './entries.ts';
import { allUnique, newestFirst, strictlyAscending } from './order.ts';
import { pageMetaSchema, sectionCopyShape } from './primitives.ts';

/**
 * Workbench (FR-WB-01, FR-WB-02, FR-WB-04, FR-WB-05): project shelves by status and the featured project with
 * its build log.
 */
export const shelfSchema = z.strictObject({
  status: projectStatusSchema,
  /** At least one: an empty shelf is left out (FR-WB-01). */
  projects: z.array(projectCardSchema).min(1),
});
export type Shelf = z.output<typeof shelfSchema>;

export const workbenchPageSchema = z
  .strictObject({
    meta: pageMetaSchema,
    ...sectionCopyShape,
    /** Non-empty shelves, in the fixed order final cut, rough cut, test footage, the drawer (enforced). */
    shelves: z.array(shelfSchema),
    /** The one featured published project, with its build log newest first (enforced; also on its own page). */
    featured: z.strictObject({
      project: projectCardSchema,
      buildLog: z.array(buildLogItemSchema),
    }),
  })
  .refine(
    (page) =>
      strictlyAscending(page.shelves.map((shelf) => PROJECT_STATUSES.indexOf(shelf.status))),
    {
      error:
        'Shelves run in the order final cut, rough cut, test footage, drawer, one shelf per status.',
      path: ['shelves'],
    },
  )
  .refine((page) => allUnique(page.shelves.flatMap((shelf) => shelf.projects.map((p) => p.id))), {
    error: 'A project appears on one shelf only.',
    path: ['shelves'],
  })
  .refine((page) => newestFirst(page.featured.buildLog.map((entry) => entry.date)), {
    error: 'The build log runs newest first.',
    path: ['featured', 'buildLog'],
  })
  .refine((page) => page.featured.project.featured, {
    error: 'The featured project must be flagged as featured.',
    path: ['featured', 'project'],
  });
export type WorkbenchPage = z.output<typeof workbenchPageSchema>;
