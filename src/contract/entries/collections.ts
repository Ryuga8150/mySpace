import { z } from 'zod';
import { ticketSchema } from './ticket';
import { momentSchema } from './moment';

/** Tickets and moments get one file per collection (D-049). */
export const ticketsFileSchema = z.strictObject({
  collection: z.literal('tickets'),
  items: z.array(ticketSchema).min(1),
});

export const momentsFileSchema = z.strictObject({
  collection: z.literal('moments'),
  items: z.array(momentSchema).min(1),
});
