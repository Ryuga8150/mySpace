import { z } from 'zod';
import { textSchema } from '../shared/primitives.ts';
import {
  educationRowSchema,
  momentRowSchema,
  projectRowSchema,
  roleRowSchema,
  tripRowSchema,
} from './entries.ts';
import { pageMetaSchema, sectionCopyShape } from './primitives.ts';

/**
 * Timeline (FR-TL-01 to FR-TL-05). One list of rows, already in display order (newest first, D-040): the
 * app does not sort. Roles hold their case studies, which open in place. Education and moments, case studies
 * and roles are anchored; projects and trips open their own pages.
 */
export const timelineRowSchema = z.discriminatedUnion('type', [
  roleRowSchema,
  educationRowSchema,
  projectRowSchema,
  tripRowSchema,
  momentRowSchema,
]);
export type TimelineRow = z.output<typeof timelineRowSchema>;

/**
 * The toolbox receipt, derived (D-053, FR-TL-05): the skills on published entries, grouped and ordered by the
 * Toolbox order block. Never a grid or progress bars.
 */
export const toolboxGroupSchema = z.strictObject({
  name: textSchema,
  skills: z.array(textSchema).min(1),
});
export type ToolboxGroup = z.output<typeof toolboxGroupSchema>;

export const timelinePageSchema = z.strictObject({
  meta: pageMetaSchema,
  ...sectionCopyShape,
  rows: z.array(timelineRowSchema),
  toolbox: z.array(toolboxGroupSchema),
});
export type TimelinePage = z.output<typeof timelinePageSchema>;
