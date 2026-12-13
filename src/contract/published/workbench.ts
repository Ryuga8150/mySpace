import { z } from 'zod';
import { projectStatusSchema } from '../entries/project.ts';
import { buildLogItemSchema, projectCardSchema } from './entries.ts';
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
    /** Non-empty shelves, in the order final cut, rough cut, test footage, the drawer. */
    shelves: z.array(shelfSchema),
    /** The one featured published project, with its build log newest first (also on its own page). */
    featured: z.strictObject({
      project: projectCardSchema,
      buildLog: z.array(buildLogItemSchema),
    }),
  })
  .refine(
    (page) => new Set(page.shelves.map((shelf) => shelf.status)).size === page.shelves.length,
    {
      error: 'Each status has at most one shelf.',
      path: ['shelves'],
    },
  )
  .refine((page) => page.featured.project.featured, {
    error: 'The featured project must be flagged as featured.',
    path: ['featured', 'project'],
  });
export type WorkbenchPage = z.output<typeof workbenchPageSchema>;
