import { z } from 'zod';
import { ruleCheck } from '../shared/check';
import { blockTempWhenPublic } from '../shared/temp-rule';
import { collectionFields, tempField } from '../shared/collections';
import { dateValueSchema } from '../shared/dates';
import { idSchema, publishStateSchema, textSchema } from '../shared/primitives';

export const TICKET_STATUSES = ['open', 'in-progress', 'closed', 'never-closes'] as const;
export const TICKET_QUESTS = ['main', 'side'] as const;
export const TICKET_PRIORITIES = ['high', 'medium', 'low'] as const;

const ticketBase = z.strictObject({
  type: z.literal('ticket'),
  id: idSchema,
  /** The ticket number, shown as `#01`. Tickets are ordered by number. */
  number: z.number().int().min(1),
  title: textSchema,
  summary: textSchema,
  /** The opened date (optional). */
  date: dateValueSchema.optional(),
  state: publishStateSchema,
  quest: z.enum(TICKET_QUESTS),
  status: z.enum(TICKET_STATUSES),
  priority: z.enum(TICKET_PRIORITIES),
  /** The entry that closed the ticket. Required with `closedDate` when the status is closed. */
  closedBy: idSchema.optional(),
  closedDate: dateValueSchema.optional(),
  ...collectionFields,
  ...tempField,
});

/** Ticket (content-model.md §4.2 and §4.3). Not used: track, cover, place. */
export const ticketSchema = blockTempWhenPublic(
  ruleCheck(
    ticketBase,
    'STRUCT-TICKET-CLOSED-FIELDS',
    'A closed ticket needs a closed-by entry and a closed date.',
    (ticket) =>
      ticket.status !== 'closed' ||
      (ticket.closedBy !== undefined && ticket.closedDate !== undefined),
    ['status'],
  ),
  (ticket) => ticket.state === 'published',
);

export type Ticket = z.output<typeof ticketSchema>;
