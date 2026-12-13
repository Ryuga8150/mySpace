import type { z } from 'zod';
import { ruleCheckEach } from '../shared/check';
import { altTextWhenPublished, type PhotoAt } from './alt-text';
import { sharingPageOf } from './sharing-pages';

/** An image address in a record, with where it sits (for example `['photos', 0, 'url']`). */
export interface UrlAt {
  readonly path: readonly (string | number)[];
  readonly url: string | undefined;
}

/** What is wrong with a photo URL, or `ok`. Exactly one verdict per address, so a fixture triggers one rule. */
export type UrlVerdict = 'ok' | 'MEDIA-URL-SYNTAX' | 'MEDIA-URL-HTTPS' | 'MEDIA-SHARING-PAGE';

/**
 * Judge one photo address by its text alone (D-152: nothing is fetched). In order:
 * 1. MEDIA-URL-SYNTAX: the WHATWG URL parser (the one browsers use) can't read it as an absolute address.
 *    This catches relative paths, protocol-relative `//host/…`, and missing hosts.
 * 2. MEDIA-URL-HTTPS: it reads fine but isn't `https:` (http, javascript, data, file, blob, ...).
 * 3. MEDIA-URL-SYNTAX again, for https addresses the parser is too forgiving about: no `https://`, no
 *    host, backslashes, spaces, or a user name or password in it.
 * 4. MEDIA-SHARING-PAGE: a known sharing-page pattern (sharing-pages.ts).
 * An empty or blank value is a missing field (STRUCT-REQUIRED-FIELD), not judged here.
 */
export function checkPhotoUrl(text: string): UrlVerdict {
  if (text.trim().length === 0) return 'ok';
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return 'MEDIA-URL-SYNTAX';
  }
  if (url.protocol !== 'https:') return 'MEDIA-URL-HTTPS';
  const afterScheme = text.slice('https://'.length);
  const authorityEnd = afterScheme.search(/[/?#]/);
  const authority = authorityEnd === -1 ? afterScheme : afterScheme.slice(0, authorityEnd);
  if (
    /\s/.test(text) ||
    text.includes('\\') ||
    !text.toLowerCase().startsWith('https://') ||
    authority === '' ||
    url.hostname === '' ||
    url.username !== '' ||
    url.password !== ''
  ) {
    return 'MEDIA-URL-SYNTAX';
  }
  return sharingPageOf(url) === undefined ? 'ok' : 'MEDIA-SHARING-PAGE';
}

const MESSAGES = {
  'MEDIA-URL-SYNTAX':
    'This photo address is not a valid absolute web address (it needs https://, a host, and no user name or password).',
  'MEDIA-URL-HTTPS': 'A photo address must use https://, not another kind of address.',
  'MEDIA-SHARING-PAGE':
    'This is a sharing page, not the image itself. Use a direct image address (one that opens the image on its own).',
} as const;

/**
 * Enforce the three media URL rules on a record's image addresses, but only when the record is
 * **published** (the same reading as SAFE-ALT-TEXT, `altTextWhenPublished`): a draft can hold a
 * placeholder address. `isPublished` is judged per record (a nested build-log entry by its own state;
 * blocks are always published). `urlsOf` lists the record's own addresses; nested records check theirs.
 */
export function mediaUrlsWhenPublished<T extends z.ZodType>(
  schema: T,
  isPublished: (value: z.output<T>) => boolean,
  urlsOf: (value: z.output<T>) => readonly UrlAt[],
): T {
  let result = schema;
  for (const code of ['MEDIA-URL-SYNTAX', 'MEDIA-URL-HTTPS', 'MEDIA-SHARING-PAGE'] as const) {
    result = ruleCheckEach(result, code, MESSAGES[code], (value) =>
      !isPublished(value)
        ? []
        : urlsOf(value)
            .filter(({ url }) => url !== undefined && checkPhotoUrl(url) === code)
            .map(({ path }) => path),
    );
  }
  return result;
}

/**
 * Everything a published photo must satisfy, in one wrapper: SAFE-ALT-TEXT and the three media URL
 * rules. `photosOf` lists the record's photos (each is checked for alt text and for its URL);
 * `moreUrlsOf` lists addresses that are not photos (a case study's diagram), which get the URL rules only.
 */
export function photoRulesWhenPublished<T extends z.ZodType>(
  schema: T,
  isPublished: (value: z.output<T>) => boolean,
  photosOf: (value: z.output<T>) => readonly PhotoAt[],
  moreUrlsOf: (value: z.output<T>) => readonly UrlAt[] = () => [],
): T {
  return mediaUrlsWhenPublished(
    altTextWhenPublished(schema, isPublished, photosOf),
    isPublished,
    (value) => [
      ...photosOf(value).map(({ path, photo }) => ({ path: [...path, 'url'], url: photo?.url })),
      ...moreUrlsOf(value),
    ],
  );
}
