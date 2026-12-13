import { z } from 'zod';
import { textSchema } from '../shared/primitives.ts';
import { isHttpsOrigin } from './addresses.ts';
import { publicLinkUrlSchema } from './link-url.ts';
import { pageMetaSchema, publishedPhotoSchema, sectionCopyShape } from './primitives.ts';

/**
 * Site-level values: what every page file carries for the frame (header, footer, page metadata).
 * From Site settings and Contact links. NOT included: the reviewed number exceptions (internal, never
 * public), the skills and tags lists and the toolbox order (they only drive checks and grouping).
 */
export const siteInfoSchema = z.strictObject({
  ownerName: textSchema,
  siteTitle: textSchema,
  siteDescription: textSchema,
  /** The public, phone-free résumé PDF (FR-GLB-03). */
  resumeUrl: publicLinkUrlSchema,
  /** The preview card image (D-043). */
  previewImage: publishedPhotoSchema,
  /** City or region only, never an address. */
  homeLocation: textSchema,
  /** Contact links (FR-GLB-04): the footer on every page and Home. `email` may be a `mailto:` address. */
  contact: z.strictObject({
    email: publicLinkUrlSchema,
    linkedin: publicLinkUrlSchema,
    github: publicLinkUrlSchema,
    leetcode: publicLinkUrlSchema,
  }),
});
export type SiteInfo = z.output<typeof siteInfoSchema>;

/**
 * The five tabs' page metadata, one per section (from the Section pages blocks): canonical address, page
 * title (the headline) and search description. The frame uses it for the tabs and every page's metadata;
 * the pipeline uses it for the sitemap. Each page's own slice carries the same `meta`.
 */
export const sectionsSchema = z.strictObject({
  home: pageMetaSchema,
  workbench: pageMetaSchema,
  timeline: pageMetaSchema,
  'beyond-work': pageMetaSchema,
  'whats-next': pageMetaSchema,
});
export type Sections = z.output<typeof sectionsSchema>;

/**
 * The 404 view's copy (the `not-found` Section pages block). It has no canonical address; unknown addresses
 * get this view with a real HTTP 404, marked not-for-indexing (FR-GLB-09).
 */
export const notFoundPageSchema = z.strictObject({
  ...sectionCopyShape,
  searchDescription: textSchema,
});
export type NotFoundPage = z.output<typeof notFoundPageSchema>;

/** What the build was for (D-151). */
export const PHASES = ['pre-content', 'content'] as const;

/**
 * The `build` object, for the banner. `sampleData` is true when the data comes from fixtures (the SAMPLE DATA
 * banner, D-151). `origin` is where the site is served. `phase` is the content phase the build ran in. `mode` says public or preview; the PUBLIC
 * schema accepts only `public` and the PREVIEW schema only `preview`.
 */
const buildShape = {
  /**
   * The site's address, for canonical URLs and the sitemap (`absoluteUrl(origin, path)`): an absolute https
   * origin with no path, query or fragment. The pipeline fills it from a committed config.
   */
  origin: z.string().refine(isHttpsOrigin, {
    error:
      'The origin is an absolute https address with no path, query or fragment, such as https://example.com.',
  }),
  sampleData: z.boolean(),
  phase: z.enum(PHASES),
};
export const publicBuildSchema = z.strictObject({ mode: z.literal('public'), ...buildShape });
export const previewBuildSchema = z.strictObject({ mode: z.literal('preview'), ...buildShape });
export type PublicBuild = z.output<typeof publicBuildSchema>;
export type PreviewBuild = z.output<typeof previewBuildSchema>;
