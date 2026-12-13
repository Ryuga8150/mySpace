import { z } from 'zod';
import { idSchema, textSchema } from '../shared/primitives.ts';
import { beyondWorkPageSchema } from './beyond-work.ts';
import { homePageSchema } from './home.ts';
import { projectPageSchema } from './project-page.ts';
import { checkIntegrity, checkPublicMedia } from './rules.ts';
import {
  notFoundPageSchema,
  previewBuildSchema,
  publicBuildSchema,
  sectionsSchema,
  siteInfoSchema,
} from './site.ts';
import { timelinePageSchema } from './timeline.ts';
import { tripPageSchema } from './trip-page.ts';
import { whatsNextPageSchema } from './whats-next.ts';
import { workbenchPageSchema } from './workbench.ts';

/** Bumped only by an owner-approved change to the shape. */
export const PUBLISHED_SCHEMA_VERSION = 1;

/** The data shared by PUBLIC and PREVIEW. Not exported on its own: use the two schemas below. */
const documentShape = {
  schemaVersion: z.literal(PUBLISHED_SCHEMA_VERSION),
  site: siteInfoSchema,
  sections: sectionsSchema,
  pages: z.strictObject({
    home: homePageSchema,
    workbench: workbenchPageSchema,
    timeline: timelinePageSchema,
    'beyond-work': beyondWorkPageSchema,
    'whats-next': whatsNextPageSchema,
  }),
  notFound: notFoundPageSchema,
  projects: z.array(projectPageSchema),
  trips: z.array(tripPageSchema),
};

const publicObject = z.strictObject({ build: publicBuildSchema, ...documentShape });

/**
 * What a PREVIEW document adds (local preview only, never deployed, D-064): the drafts and temp values it
 * shows, flagged so the preview can mark them.
 * - `drafts`: the IDs of the draft entries that are included.
 * - `temp`: placeholders. `target` is an entry ID, or a block name for block content (`site-settings`,
 *   `hero`, `section-page:home`, ...); `fields` are the temp field names from the content.
 */
export const previewFlagsSchema = z.strictObject({
  drafts: z.array(idSchema),
  temp: z.array(z.strictObject({ target: textSchema, fields: z.array(textSchema).min(1) })),
});
export type PreviewFlags = z.output<typeof previewFlagsSchema>;

const previewObject = z.strictObject({
  build: previewBuildSchema,
  ...documentShape,
  preview: previewFlagsSchema,
});

/**
 * The PUBLIC published data: one JSON document holding everything the deployed site shows, and nothing else.
 * Structurally cannot hold a draft or a temp value: no entry has a `state` or `temp`, there is no `preview`
 * object, and every object is strict, so a stray field is rejected rather than ignored.
 */
export const publishedSiteSchema = publicObject
  .superRefine(checkIntegrity)
  .superRefine(checkPublicMedia);
export type PublishedSite = z.output<typeof publishedSiteSchema>;

/**
 * The PREVIEW published data: the same document, with `build.mode: 'preview'`, drafts and temp values
 * included and listed in `preview`. For the local preview only.
 */
export const previewSiteSchema = previewObject.superRefine(checkIntegrity);
export type PreviewSite = z.output<typeof previewSiteSchema>;

/** Either document. Page slices are the same in both, so code that renders a page can take this. */
export const siteDocumentSchema = z.union([publishedSiteSchema, previewSiteSchema]);
export type SiteDocument = PublishedSite | PreviewSite;
