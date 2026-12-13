import { z } from 'zod';
import { photoRulesWhenPublished } from '../media/url-rules.ts';
import { photoSchema } from '../media/photo.ts';
import { blockTempWhenPublic } from '../shared/temp-rule.ts';
import { tempField } from '../shared/collections.ts';
import { idSchema, linkUrlSchema, textSchema } from '../shared/primitives.ts';

/**
 * The 11 blocks (content-model.md §4.4). Blocks have no ID, no address and no draft state: they are
 * always part of the published site, so any temp marker in a block blocks publishing (§6).
 * Each file names its block in the `block` field.
 */
const alwaysPublic = () => true;

const siteSettingsBase = z.strictObject({
  block: z.literal('site-settings'),
  ownerName: textSchema,
  siteTitle: textSchema,
  siteDescription: textSchema,
  /** The public, phone-free résumé PDF. */
  resumeUrl: linkUrlSchema,
  /** The preview card image. */
  previewImage: photoSchema,
  /** City or region only, never an address. */
  homeLocation: textSchema,
  /** Phone-check matches the owner has reviewed and approved. */
  reviewedNumberExceptions: z
    .array(z.strictObject({ text: textSchema, note: textSchema.optional() }))
    .default([]),
  ...tempField,
});

export const siteSettingsSchema = photoRulesWhenPublished(
  blockTempWhenPublic(siteSettingsBase, alwaysPublic),
  alwaysPublic,
  (settings) => [{ path: ['previewImage'], photo: settings.previewImage }],
);

export const SECTIONS = [
  'home',
  'workbench',
  'timeline',
  'beyond-work',
  'whats-next',
  'not-found',
] as const;

/** One per tab, plus the 404 (`not-found`). */
export const sectionPageSchema = blockTempWhenPublic(
  z.strictObject({
    block: z.literal('section-page'),
    section: z.enum(SECTIONS),
    headline: textSchema,
    /** The intro, in the storyteller voice. */
    intro: textSchema,
    /** The search description (NFR-SEO-01). */
    searchDescription: textSchema,
    ...tempField,
  }),
  alwaysPublic,
);

const heroBase = z.strictObject({
  block: z.literal('hero'),
  identityLine: textSchema,
  photo: photoSchema,
  ...tempField,
});

export const heroSchema = photoRulesWhenPublished(
  blockTempWhenPublic(heroBase, alwaysPublic),
  alwaysPublic,
  (hero) => [{ path: ['photo'], photo: hero.photo }],
);

export const nowReceiptSchema = blockTempWhenPublic(
  z.strictObject({
    block: z.literal('now-receipt'),
    /** Labelled lines, for example building, learning, next trip, playing or eating. */
    lines: z.array(z.strictObject({ label: textSchema, text: textSchema })).min(1),
    ...tempField,
  }),
  alwaysPublic,
);

const exhibitSlotSchema = z.strictObject({
  /** The ID of the entry the slot links to. */
  entry: idSchema,
  headline: textSchema,
  /** The key-result phrase the red-pen circle marks. */
  keyResult: textSchema,
});

export const exhibitsSchema = blockTempWhenPublic(
  z.strictObject({
    block: z.literal('exhibits'),
    slots: z.strictObject({
      work: exhibitSlotSchema,
      project: exhibitSlotSchema,
      academic: exhibitSlotSchema,
    }),
    ...tempField,
  }),
  alwaysPublic,
);

const rowSchema = z.strictObject({ label: textSchema, value: textSchema });

export const padThaiLedgerSchema = blockTempWhenPublic(
  z.strictObject({
    block: z.literal('pad-thai-ledger'),
    rows: z.array(rowSchema).min(1),
    ...tempField,
  }),
  alwaysPublic,
);

export const badmintonScoreSheetSchema = blockTempWhenPublic(
  z.strictObject({
    block: z.literal('badminton-score-sheet'),
    rows: z.array(rowSchema).min(1),
    ...tempField,
  }),
  alwaysPublic,
);

export const contactLinksSchema = blockTempWhenPublic(
  z.strictObject({
    block: z.literal('contact-links'),
    /** A `mailto:` address or a contact page. */
    email: linkUrlSchema,
    linkedin: linkUrlSchema,
    github: linkUrlSchema,
    leetcode: linkUrlSchema,
    ...tempField,
  }),
  alwaysPublic,
);

export const toolboxOrderSchema = blockTempWhenPublic(
  z.strictObject({
    block: z.literal('toolbox-order'),
    /** Grouping and order of skills. Every name must come from the skills list. */
    groups: z
      .array(z.strictObject({ name: textSchema, skills: z.array(textSchema).min(1) }))
      .min(1),
    ...tempField,
  }),
  alwaysPublic,
);

export const skillsListSchema = blockTempWhenPublic(
  z.strictObject({
    block: z.literal('skills-list'),
    skills: z.array(textSchema),
    ...tempField,
  }),
  alwaysPublic,
);

export const tagsListSchema = blockTempWhenPublic(
  z.strictObject({
    block: z.literal('tags-list'),
    tags: z.array(textSchema),
    ...tempField,
  }),
  alwaysPublic,
);

export type SiteSettings = z.output<typeof siteSettingsSchema>;
export type SectionPage = z.output<typeof sectionPageSchema>;
export type Hero = z.output<typeof heroSchema>;
export type NowReceipt = z.output<typeof nowReceiptSchema>;
export type Exhibits = z.output<typeof exhibitsSchema>;
export type PadThaiLedger = z.output<typeof padThaiLedgerSchema>;
export type BadmintonScoreSheet = z.output<typeof badmintonScoreSheetSchema>;
export type ContactLinks = z.output<typeof contactLinksSchema>;
export type ToolboxOrder = z.output<typeof toolboxOrderSchema>;
export type SkillsList = z.output<typeof skillsListSchema>;
export type TagsList = z.output<typeof tagsListSchema>;
