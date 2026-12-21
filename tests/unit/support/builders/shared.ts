import type { z } from 'zod';
import type { PublishedPhoto, RichText } from '@/contract/published/index.ts';

/**
 * What every builder shares (D-160). A builder is a small typed function that returns a valid published
 * shape, takes overrides, and by default checks its result against the matching published schema, so a
 * builder can never drift from the contract. It is synthetic: `sample-` ids, `example.com` addresses.
 */

/** Builder options. */
export interface BuilderOptions {
  /**
   * Check the result against the published schema (default true). Turn it off only to build a deliberately
   * invalid shape, for example to test that something refuses it.
   */
  readonly validate?: boolean;
}

/** Returns `value`, after checking it with `schema` unless the options say not to. Throws a readable error. */
export function checked<S extends z.ZodType>(
  name: string,
  schema: S,
  value: z.input<S>,
  options: BuilderOptions = {},
): z.output<S> {
  if (options.validate === false) return value as z.output<S>;
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const problems = result.error.issues
    .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');
  throw new Error(
    `The ${name} builder produced a shape the published schema refuses:\n${problems}`,
  );
}

/** One paragraph of plain text, as published rich text. */
export function paragraph(text: string): RichText {
  return [{ type: 'paragraph', children: [{ type: 'text', value: text }] }];
}

/** The nth sample photo (alt text, not decorative), counting from 1. */
export function samplePhoto(n = 1, overrides: Partial<PublishedPhoto> = {}): PublishedPhoto {
  return {
    url: `https://example.com/sample-media/photo-${n}.jpg`,
    alt: `A synthetic sample photo ${n}.`,
    decorative: false,
    ...overrides,
  };
}
