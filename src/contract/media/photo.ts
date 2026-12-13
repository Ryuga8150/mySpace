import { z } from 'zod';
import { textSchema } from '../shared/primitives';

/**
 * The URL of a photo at its external host (D-152). T2 only requires a non-empty string here.
 * T3 adds the URL rules (valid syntax, HTTPS only, not a sharing page: MEDIA-URL-SYNTAX, MEDIA-URL-HTTPS,
 * MEDIA-SHARING-PAGE) by extending this schema.
 */
export const photoUrlSchema = textSchema;

/**
 * A photo reference (content-model.md §4.3 and §8): URL, alt text, the decorative flag and an optional
 * caption. mySpace never holds the photo itself.
 *
 * Alt text is optional at the field level, so a draft may leave it out. The rule that a published,
 * non-decorative photo has alt text (SAFE-ALT-TEXT) is enforced by the record that holds the photo, using
 * `altTextWhenPublished` (see alt-text.ts), because it depends on that record's publish state.
 */
export const photoSchema = z.strictObject({
  url: photoUrlSchema,
  alt: z.string().optional(),
  decorative: z.boolean().default(false),
  caption: textSchema.optional(),
});

export type Photo = z.output<typeof photoSchema>;
