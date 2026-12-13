import { z } from 'zod';
import { textSchema } from '../shared/primitives.ts';

/**
 * The URL of a photo at its external host (D-152). The field itself only requires a non-empty string.
 * The URL rules (valid syntax, HTTPS only, not a sharing page: MEDIA-URL-SYNTAX, MEDIA-URL-HTTPS,
 * MEDIA-SHARING-PAGE) apply to *published* photos only, so, like SAFE-ALT-TEXT, they are enforced by the
 * record that holds the photo (`photoRulesWhenPublished`, url-rules.ts), not by this field.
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
