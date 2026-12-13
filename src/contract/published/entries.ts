import { z } from 'zod';
import { projectStatusSchema } from '../entries/project.ts';
import { placeSchema } from '../entries/trip.ts';
import { TICKET_PRIORITIES, TICKET_QUESTS, TICKET_STATUSES } from '../entries/ticket.ts';
import { linkSchema } from '../shared/collections.ts';
import {
  dateOrRangeSchema,
  dateRangeSchema,
  dateValueSchema,
  dayDateSchema,
} from '../shared/dates.ts';
import { idSchema, textSchema, trackSchema } from '../shared/primitives.ts';
import { hrefMatchesType, type EntryTypeName } from './addresses.ts';
import {
  entryRefSchema,
  entryTypeNameSchema,
  hrefSchema,
  publishedDiagramSchema,
  publishedPhotoSchema,
} from './primitives.ts';
import { richTextSchema } from './rich-text.ts';

/**
 * The resolved entries (content-model.md §4.2, §4.3), in the forms the pages show them. There is no
 * publish state and no temp marker anywhere in these shapes: published data holds only published entries.
 * References to other entries are `EntryRef`s, never raw IDs. Every entry-like object has a `type` (the
 * registry maps it to a presenter, modules.md §6), an `id`, and an `href`; anchored entries also have an
 * `anchor` (the fragment, always equal to the ID, FR-GLB-05).
 */

/** The collections every full entry carries (§4.2). They are always present, and may be empty. */
const collections = {
  skills: z.array(textSchema),
  tags: z.array(textSchema),
  links: z.array(linkSchema),
  related: z.array(entryRefSchema),
};

/** The same without `related`, for cards and one-line rows. */
const lightCollections = {
  skills: z.array(textSchema),
  tags: z.array(textSchema),
  links: z.array(linkSchema),
};

/** `type`, `id` and `href` of an entry. */
const identity = <T extends EntryTypeName>(type: T) => ({
  type: z.literal(type),
  id: idSchema,
  href: hrefSchema,
});

/** `type`, `id`, `href` and the anchor of an entry that lives at a fragment of a page. */
const anchored = <T extends EntryTypeName>(type: T) => ({
  ...identity(type),
  anchor: idSchema,
});

/** Checks that an entry's address matches its type and ID, and that its anchor is its ID. */
export function addressed<
  S extends z.ZodType<{ type: EntryTypeName; id: string; href: string; anchor?: string }>,
>(schema: S): S {
  return schema.refine(
    (entry) =>
      hrefMatchesType(entry.type, entry.id, entry.href) &&
      (entry.anchor === undefined || entry.anchor === entry.id),
    {
      error:
        'The address and anchor of an entry are built from its type and ID (content-model.md §4.1).',
      path: ['href'],
    },
  ) as S;
}

/** Prose (content-model.md §4.3): a rich-text tree, never a Markdown or HTML string (rich-text.ts). */
const prose = richTextSchema;

// --- Case study and role (Timeline) -------------------------------------------------------------

/** A case study, opened in place inside its role. Without a date it shows none (§4.3). */
export const caseStudySchema = addressed(
  z.strictObject({
    ...anchored('case-study'),
    title: textSchema,
    /** The TL;DR. */
    summary: textSchema,
    /** One line, shown first. */
    outcome: textSchema,
    date: dateRangeSchema.optional(),
    cover: publishedPhotoSchema.optional(),
    problem: prose,
    myPart: prose,
    constraints: prose,
    outcomeDetail: prose,
    whatIdDoDifferently: prose,
    diagram: publishedDiagramSchema.optional(),
    ...collections,
  }),
);
export type CaseStudy = z.output<typeof caseStudySchema>;

/** A role, with its published case studies in order (§4.3). */
export const roleRowSchema = addressed(
  z.strictObject({
    ...anchored('role'),
    track: z.literal('work'),
    /** The job title. */
    title: textSchema,
    company: textSchema,
    /** The context line. */
    summary: textSchema,
    place: textSchema,
    date: dateRangeSchema,
    caseStudies: z.array(caseStudySchema),
    ...collections,
  }),
);
export type RoleRow = z.output<typeof roleRowSchema>;

// --- Education, moment (Timeline) ---------------------------------------------------------------

export const educationRowSchema = addressed(
  z.strictObject({
    ...anchored('education'),
    track: z.literal('school'),
    /** The degree. */
    title: textSchema,
    institution: textSchema,
    summary: textSchema.optional(),
    place: textSchema.optional(),
    date: dateRangeSchema,
    cgpa: textSchema.optional(),
    highlights: z
      .array(z.strictObject({ text: textSchema, entry: entryRefSchema.optional() }))
      .min(1),
    ...collections,
  }),
);
export type EducationRow = z.output<typeof educationRowSchema>;

export const momentRowSchema = addressed(
  z.strictObject({
    ...anchored('moment'),
    track: trackSchema,
    title: textSchema,
    summary: textSchema,
    date: dateValueSchema,
    place: textSchema.optional(),
    ...collections,
  }),
);
export type MomentRow = z.output<typeof momentRowSchema>;

// --- Project and build log (Workbench, project page, Timeline) ----------------------------------

/**
 * A project as a card (Workbench shelves, the top of the project page). The stack is `skills`. `links` are
 * the repo and demo links, only those that exist (FR-WB-02). Mirrors the contract's project rules for the
 * "added" note, progress and cause of death.
 */
export const projectCardSchema = addressed(
  z
    .strictObject({
      ...identity('project'),
      title: textSchema,
      /** The pitch. */
      summary: textSchema,
      status: projectStatusSchema,
      date: dateOrRangeSchema,
      cover: publishedPhotoSchema.optional(),
      featured: z.boolean(),
      builtWhileLearning: z.boolean(),
      /** What was added beyond the course. Present whenever `builtWhileLearning` is true. */
      addedNote: textSchema.optional(),
      /** Percent. Rough cut only. */
      progress: z.number().int().min(0).max(100).optional(),
      /** Drawer only, when meaningful. */
      causeOfDeath: textSchema.optional(),
      ...lightCollections,
    })
    .refine((card) => !card.builtWhileLearning || card.addedNote !== undefined, {
      error: 'A project built while learning needs an "added" note.',
      path: ['addedNote'],
    })
    .refine((card) => card.progress === undefined || card.status === 'rough-cut', {
      error: 'Progress is only used for a rough cut.',
      path: ['progress'],
    })
    .refine((card) => card.causeOfDeath === undefined || card.status === 'drawer', {
      error: 'Cause of death is only used for a project in the drawer.',
      path: ['causeOfDeath'],
    }),
);
export type ProjectCard = z.output<typeof projectCardSchema>;

/** A build-log entry: dated to the day, on its project's page (§4.1). */
export const buildLogItemSchema = addressed(
  z.strictObject({
    ...anchored('build-log-entry'),
    title: textSchema.optional(),
    date: dayDateSchema,
    changed: prose,
    next: prose.optional(),
    photos: z.array(publishedPhotoSchema),
    ...collections,
  }),
);
export type BuildLogItem = z.output<typeof buildLogItemSchema>;

/** A project as one row of the Timeline (builds track). It opens its own page. */
export const projectRowSchema = addressed(
  z.strictObject({
    ...identity('project'),
    track: z.literal('builds'),
    title: textSchema,
    summary: textSchema,
    status: projectStatusSchema,
    date: dateOrRangeSchema,
    ...lightCollections,
  }),
);
export type ProjectRow = z.output<typeof projectRowSchema>;

// --- Trip (Beyond Work, trip page, Timeline) ----------------------------------------------------

/** A trip as a card. The shared date range is the trip date (§4.3). */
export const tripCardSchema = addressed(
  z.strictObject({
    ...identity('trip'),
    title: textSchema,
    summary: textSchema,
    date: dateRangeSchema,
    cover: publishedPhotoSchema,
    places: z.array(placeSchema).min(1),
    tags: z.array(textSchema),
  }),
);
export type TripCard = z.output<typeof tripCardSchema>;

/** A trip as a compact one-liner on the Timeline (travel track). It opens its own page. */
export const tripRowSchema = addressed(
  z.strictObject({
    ...identity('trip'),
    track: z.literal('travel'),
    title: textSchema,
    summary: textSchema,
    date: dateRangeSchema,
    places: z.array(placeSchema).min(1),
    tags: z.array(textSchema),
  }),
);
export type TripRow = z.output<typeof tripRowSchema>;

// --- Ticket (What's Next) -----------------------------------------------------------------------

/**
 * A ticket. Shown as `#01` from `number`. `date` is the opened date. `closedBy` and `closedDate` are
 * present when the status is closed (§4.3).
 */
export const ticketItemSchema = addressed(
  z
    .strictObject({
      ...anchored('ticket'),
      number: z.number().int().min(1),
      title: textSchema,
      summary: textSchema,
      date: dateValueSchema.optional(),
      quest: z.enum(TICKET_QUESTS),
      status: z.enum(TICKET_STATUSES),
      priority: z.enum(TICKET_PRIORITIES),
      closedBy: entryRefSchema.optional(),
      closedDate: dateValueSchema.optional(),
      ...collections,
    })
    .refine(
      (ticket) =>
        ticket.status !== 'closed' ||
        (ticket.closedBy !== undefined && ticket.closedDate !== undefined),
      { error: 'A closed ticket needs a closed-by entry and a closed date.', path: ['status'] },
    ),
);
export type TicketItem = z.output<typeof ticketItemSchema>;

// --- Teaser and exhibit entries -----------------------------------------------------------------

/** One entry in the Home timeline teaser: a Timeline entry in its short form (FR-HOME-04, D-098). */
export const teaserItemSchema = z
  .strictObject({
    type: z.enum(['role', 'education', 'project', 'trip', 'moment']),
    id: idSchema,
    track: trackSchema,
    title: textSchema,
    summary: textSchema.optional(),
    date: dateOrRangeSchema,
    href: hrefSchema,
  })
  .refine((item) => hrefMatchesType(item.type, item.id, item.href), {
    error: 'This address does not match the entry it points to (content-model.md §4.1).',
    path: ['href'],
  });
export type TeaserItem = z.output<typeof teaserItemSchema>;

/** The shared fields of the entry an exhibit links to (title, date, address; D-052). */
export const exhibitEntrySchema = z
  .strictObject({
    id: idSchema,
    type: entryTypeNameSchema,
    title: textSchema,
    date: dateOrRangeSchema.optional(),
    href: hrefSchema,
  })
  .refine((entry) => hrefMatchesType(entry.type, entry.id, entry.href), {
    error: 'This address does not match the entry it points to (content-model.md §4.1).',
    path: ['href'],
  });
