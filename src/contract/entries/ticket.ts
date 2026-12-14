import { z } from 'zod';
import { ruleCheck } from '../shared/check.ts';
import { blockTempWhenPublic } from '../shared/temp-rule.ts';
import { collectionFields, tempField } from '../shared/collections.ts';
import { dateValueSchema } from '../shared/dates.ts';
import { idSchema, publishStateSchema, textSchema } from '../shared/primitives.ts';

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

/** The ID a ticket must have: `ticket-NN`, with NN the number written to at least two digits. */
export function expectedTicketId(number: number): string {
  return `ticket-${String(number).padStart(2, '0')}`;
}

/** Fixture IDs carry a `sample-` prefix in front (workflow.md §16.2); real tickets never do. */
export function ticketIdMatchesNumber(id: string, number: number): boolean {
  const expected = expectedTicketId(number);
  return id === expected || id === `sample-${expected}`;
}

/** Ticket (content-model.md §4.2 and §4.3). Not used: track, cover, place. */
export const ticketSchema = blockTempWhenPublic(
  ruleCheck(
    ruleCheck(
      ticketBase,
      'FORMAT-TICKET-ID',
      'A ticket ID is "ticket-" and the ticket number with at least two digits (ticket-07 for number 7), and must agree with the number.',
      (ticket) => ticketIdMatchesNumber(ticket.id, ticket.number),
      ['id'],
    ),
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
