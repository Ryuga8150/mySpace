import { z } from 'zod';
import { photoSchema } from '../media/photo.ts';
import { idSchema, textSchema } from '../shared/primitives.ts';
import { ENTRY_TYPE_NAMES, hrefMatchesType } from './addresses.ts';
import { publicLinkUrlSchema } from './link-url.ts';

/**
 * Building blocks shared by every page slice of the published data. Every value is JSON-serialisable
 * text, numbers, booleans, arrays and objects: no Date, Map or function, and no `undefined` (an absent
 * optional value is simply left out). Optional fields are named `…?` below; everything else is always there.
 */

/**
 * A canonical page address (`/`, `/workbench`, `/projects/plura`), optionally with a fragment
 * (`/timeline#ion-data-heavy-screens`). Lowercase with hyphens, built from IDs (D-050, D-065).
 */
export const hrefSchema = z
  .string()
  .regex(
    /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?(?:#[a-z0-9]+(?:-[a-z0-9]+)*)?$/,
    {
      error:
        'An address is a path such as /timeline or /projects/plura, with an optional #fragment.',
    },
  );

/** A page address with no fragment. */
export const pathSchema = hrefSchema.refine((value) => !value.includes('#'), {
  error: 'A page path has no #fragment.',
});

/**
 * A photo, in the contract's shape (url, alt, decorative, caption). `decorative` is always written out.
 * In PUBLIC data the URL rules (https, not a sharing page) and the alt-text rule (alt text unless
 * decorative) are enforced by the document (rules.ts), because a draft in PREVIEW may still hold a
 * placeholder.
 */
export const publishedPhotoSchema = photoSchema.extend({ decorative: z.boolean() });
export type PublishedPhoto = z.output<typeof publishedPhotoSchema>;

/** A redrawn diagram: its image address and the required text description. */
export const publishedDiagramSchema = z.strictObject({ url: textSchema, description: textSchema });

export const entryTypeNameSchema = z.enum(ENTRY_TYPE_NAMES);

/**
 * A reference to another entry, already resolved: no lookup is needed to show or follow it. `title` is
 * the link text (the pipeline falls back to a readable label for an untitled build-log entry).
 */
export const entryRefSchema = z
  .strictObject({
    id: idSchema,
    type: entryTypeNameSchema,
    title: textSchema,
    href: hrefSchema,
  })
  .refine((ref) => hrefMatchesType(ref.type, ref.id, ref.href), {
    error: 'This address does not match the entry it points to (content-model.md §4.1).',
    path: ['href'],
  });
export type EntryRef = z.output<typeof entryRefSchema>;

/** Page metadata (NFR-SEO-01): the canonical address, the page title and the search description. */
export const pageMetaSchema = z.strictObject({
  path: pathSchema,
  title: textSchema,
  description: textSchema,
});
export type PageMeta = z.output<typeof pageMetaSchema>;

/** A section's own copy (from its Section pages block): headline and intro in the storyteller voice. */
export const sectionCopyShape = { headline: textSchema, intro: textSchema };

/** A labelled row (Pad thai ledger, Badminton score sheet) or a labelled line (Now receipt). */
export const labelledRowSchema = z.strictObject({ label: textSchema, value: textSchema });
export type LabelledRow = z.output<typeof labelledRowSchema>;

/** An external link (a label and an address): the contract's link shape, with the published address rule. */
export const publishedLinkSchema = z.strictObject({ label: textSchema, url: publicLinkUrlSchema });
export type PublishedLink = z.output<typeof publishedLinkSchema>;
