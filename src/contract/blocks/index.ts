import { z } from 'zod';
import {
  badmintonScoreSheetSchema,
  contactLinksSchema,
  exhibitsSchema,
  heroSchema,
  nowReceiptSchema,
  padThaiLedgerSchema,
  sectionPageSchema,
  siteSettingsSchema,
  skillsListSchema,
  tagsListSchema,
  toolboxOrderSchema,
} from './blocks.ts';

export * from './blocks.ts';

/** The 11 blocks, by the name used in the `block` field. */
export const BLOCK_SCHEMAS = {
  'site-settings': siteSettingsSchema,
  'section-page': sectionPageSchema,
  hero: heroSchema,
  'now-receipt': nowReceiptSchema,
  exhibits: exhibitsSchema,
  'pad-thai-ledger': padThaiLedgerSchema,
  'badminton-score-sheet': badmintonScoreSheetSchema,
  'contact-links': contactLinksSchema,
  'toolbox-order': toolboxOrderSchema,
  'skills-list': skillsListSchema,
  'tags-list': tagsListSchema,
} as const;

export type BlockName = keyof typeof BLOCK_SCHEMAS;
export const BLOCK_NAMES = Object.keys(BLOCK_SCHEMAS) as BlockName[];

/** Any block, told apart by its `block` name. */
export const blockSchema = z.discriminatedUnion('block', [
  siteSettingsSchema,
  sectionPageSchema,
  heroSchema,
  nowReceiptSchema,
  exhibitsSchema,
  padThaiLedgerSchema,
  badmintonScoreSheetSchema,
  contactLinksSchema,
  toolboxOrderSchema,
  skillsListSchema,
  tagsListSchema,
]);

export type Block = z.output<typeof blockSchema>;
