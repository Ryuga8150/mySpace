import { z } from 'zod';
import { ruleCheck } from '../shared/check';
import { textSchema } from '../shared/primitives';

/**
 * The URL of a photo at its external host (D-152). T2 only requires a non-empty string here.
 * T3 adds the URL rules (valid syntax, HTTPS only, not a sharing page: MEDIA-URL-SYNTAX, MEDIA-URL-HTTPS,
 * MEDIA-SHARING-PAGE) by extending this schema.
 */
export const photoUrlSchema = textSchema;

/**
 * A photo reference (content-model.md §4.3 and §8): URL, alt text (required unless the photo is
 * decorative), the decorative flag and an optional caption. mySpace never holds the photo itself.
 */
export const photoSchema = ruleCheck(
  z.strictObject({
    url: photoUrlSchema,
    alt: z.string().optional(),
    decorative: z.boolean().default(false),
    caption: textSchema.optional(),
  }),
  'SAFE-ALT-TEXT',
  'A photo needs alt text unless it is marked decorative.',
  (photo) => photo.decorative || (photo.alt !== undefined && photo.alt.trim().length > 0),
  ['alt'],
);

export type Photo = z.output<typeof photoSchema>;
