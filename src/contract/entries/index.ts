import { z } from 'zod';
import { buildLogEntrySchema } from './build-log-entry';
import { caseStudySchema } from './case-study';
import { educationSchema } from './education';
import { momentSchema } from './moment';
import { projectSchema } from './project';
import { roleSchema } from './role';
import { ticketSchema } from './ticket';
import { tripSchema } from './trip';

export { buildLogEntrySchema, type BuildLogEntry } from './build-log-entry';
export { caseStudySchema, diagramSchema, type CaseStudy } from './case-study';
export { educationSchema, highlightSchema, type Education } from './education';
export { momentSchema, type Moment } from './moment';
export {
  projectSchema,
  projectStatusSchema,
  PROJECT_STATUSES,
  type Project,
  type ProjectStatus,
} from './project';
export { roleSchema, type Role } from './role';
export {
  ticketSchema,
  expectedTicketId,
  ticketIdMatchesNumber,
  TICKET_PRIORITIES,
  TICKET_QUESTS,
  TICKET_STATUSES,
  type Ticket,
} from './ticket';
export { tripSchema, placeSchema, type Trip } from './trip';
export { ticketsFileSchema, momentsFileSchema } from './collections';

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
