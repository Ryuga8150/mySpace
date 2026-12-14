import { z } from 'zod';
import { idSchema, linkUrlSchema, textSchema } from './primitives.ts';

/** A link: a label and an address (content-model.md §4.2). */
export const linkSchema = z.strictObject({ label: textSchema, url: linkUrlSchema });
export type Link = z.output<typeof linkSchema>;

/**
 * The collection fields every entry has, and every one may be empty (§4.2).
 * Whether each skill and tag is in its shared list is a cross-entry rule (LIST-NOT-IN-LIST).
 */
export const collectionFields = {
  skills: z.array(textSchema).default([]),
  tags: z.array(textSchema).default([]),
  links: z.array(linkSchema).default([]),
  related: z.array(idSchema).default([]),
};

/**
 * Temp markers (D-054). Any value in an entry or block can be marked temp, meaning "placeholder, replace
 * before launch". A marker is the name of the field (for example `summary` or `cover.alt`) in the record's
 * `temp` list. A published entry, or any block, with a non-empty list blocks publishing.
 */
export const tempField = { temp: z.array(textSchema).default([]) };
