import { z } from 'zod';
import { ticketItemSchema } from './entries.ts';
import { pageMetaSchema, sectionCopyShape } from './primitives.ts';

/** What's Next (FR-WN-01, FR-WN-02): tickets, ordered by number. Main and side quests are told apart by `quest`. */
export const whatsNextPageSchema = z.strictObject({
  meta: pageMetaSchema,
  ...sectionCopyShape,
  tickets: z.array(ticketItemSchema),
});
export type WhatsNextPage = z.output<typeof whatsNextPageSchema>;
