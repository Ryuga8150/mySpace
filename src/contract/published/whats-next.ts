import { z } from 'zod';
import { ticketItemSchema } from './entries.ts';
import { allUnique, strictlyAscending } from './order.ts';
import { pageMetaSchema, sectionCopyShape } from './primitives.ts';

/** What's Next (FR-WN-01, FR-WN-02): tickets, ordered by number (enforced). Main and side quests are told apart by `quest`. */
export const whatsNextPageSchema = z
  .strictObject({
    meta: pageMetaSchema,
    ...sectionCopyShape,
    tickets: z.array(ticketItemSchema),
  })
  .refine((page) => strictlyAscending(page.tickets.map((ticket) => ticket.number)), {
    error: 'Tickets are in ascending order of number, each number once.',
    path: ['tickets'],
  })
  .refine((page) => allUnique(page.tickets.map((ticket) => ticket.id)), {
    error: 'A ticket appears once.',
    path: ['tickets'],
  });
export type WhatsNextPage = z.output<typeof whatsNextPageSchema>;
