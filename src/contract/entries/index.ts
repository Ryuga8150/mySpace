import { z } from 'zod';
import { buildLogEntrySchema } from './build-log-entry.ts';
import { caseStudySchema } from './case-study.ts';
import { educationSchema } from './education.ts';
import { momentSchema } from './moment.ts';
import { projectSchema } from './project.ts';
import { roleSchema } from './role.ts';
import { ticketSchema } from './ticket.ts';
import { tripSchema } from './trip.ts';

export { buildLogEntrySchema, type BuildLogEntry } from './build-log-entry.ts';
export { caseStudySchema, diagramSchema, type CaseStudy } from './case-study.ts';
export { educationSchema, highlightSchema, type Education } from './education.ts';
export { momentSchema, type Moment } from './moment.ts';
export {
  projectSchema,
  projectStatusSchema,
  PROJECT_STATUSES,
  type Project,
  type ProjectStatus,
} from './project.ts';
export { roleSchema, type Role } from './role.ts';
export {
  ticketSchema,
  expectedTicketId,
  ticketIdMatchesNumber,
  TICKET_PRIORITIES,
  TICKET_QUESTS,
  TICKET_STATUSES,
  type Ticket,
} from './ticket.ts';
export { tripSchema, placeSchema, type Trip } from './trip.ts';
export { ticketsFileSchema, momentsFileSchema } from './collections.ts';

/** The 8 entry types, by the name used in the `type` field (docs: modules.md §9 naming). */
export const ENTRY_SCHEMAS = {
  role: roleSchema,
  'case-study': caseStudySchema,
  education: educationSchema,
  project: projectSchema,
  'build-log-entry': buildLogEntrySchema,
  trip: tripSchema,
  ticket: ticketSchema,
  moment: momentSchema,
} as const;

export type EntryType = keyof typeof ENTRY_SCHEMAS;
export const ENTRY_TYPES = Object.keys(ENTRY_SCHEMAS) as EntryType[];

/** Any entry, told apart by its `type`. */
export const entrySchema = z.discriminatedUnion('type', [
  roleSchema,
  caseStudySchema,
  educationSchema,
  projectSchema,
  buildLogEntrySchema,
  tripSchema,
  ticketSchema,
  momentSchema,
]);

export type Entry = z.output<typeof entrySchema>;
