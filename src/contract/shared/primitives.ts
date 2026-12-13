import { z } from 'zod';
import { errorUnlessMissing } from './check.ts';
import { tag } from '../rules/tag.ts';

/** A non-empty piece of text. An empty value counts as "missing" for a required field. */
export const textSchema = z.string().min(1);

/**
 * An ID (D-050): readable, lowercase words, digits and hyphens. Set when an entry is created and never
 * changed. Uniqueness across all content is a cross-entry rule (ID-DUPLICATE).
 */
export const idSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    error:
      'An ID uses lowercase letters, digits and single hyphens, for example "plura-log-2024-04-12".',
  });

/** An external address. Only URL syntax is checked; whether it is live is a warning in the pipeline. */
export const linkUrlSchema = z.url({
  error: (issue) =>
    issue.code === 'invalid_format'
      ? tag('LINK-URL-SYNTAX', 'This is not a valid web address.')
      : errorUnlessMissing('LINK-URL-SYNTAX', 'This is not a valid web address.')(issue),
});

export const publishStateSchema = z.enum(['draft', 'published']);
export type PublishState = z.output<typeof publishStateSchema>;

export const TRACKS = ['work', 'school', 'builds', 'travel', 'life'] as const;
export const trackSchema = z.enum(TRACKS);
export type Track = z.output<typeof trackSchema>;
