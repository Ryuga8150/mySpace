import { z } from 'zod';
import { textSchema } from '../shared/primitives.ts';
import { buildLogItemSchema, projectCardSchema } from './entries.ts';
import { entryRefSchema, pageMetaSchema, publishedPhotoSchema } from './primitives.ts';
import { projectPath } from './addresses.ts';

/**
 * A project's page, at `/projects/<id>` (FR-WB-03). The `project` card carries the shared fields, stack,
 * links, status labels, progress and cause of death; the rest is the page's own content. The build log is
 * newest first. Build-log entries are anchored here (`/projects/<id>#<build-log-id>`).
 */
export const projectPageSchema = z
  .strictObject({
    meta: pageMetaSchema,
    project: projectCardSchema,
    whyIBuiltIt: textSchema,
    lessons: textSchema,
    photos: z.array(publishedPhotoSchema),
    buildLog: z.array(buildLogItemSchema),
    related: z.array(entryRefSchema),
  })
  .refine((page) => page.meta.path === projectPath(page.project.id), {
    error: 'A project page lives at /projects/<id>.',
    path: ['meta', 'path'],
  });
export type ProjectPage = z.output<typeof projectPageSchema>;
