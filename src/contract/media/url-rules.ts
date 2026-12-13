import { z } from 'zod';
import { tag } from '../rules/tag.ts';
import { altTextWhenPublished, type PhotoAt } from './alt-text.ts';
import { sharingPageOf } from './sharing-pages.ts';

/** An image address in a record, with where it sits (for example `['photos', 0, 'url']`). */
export interface UrlAt {
  readonly path: readonly (string | number)[];
  readonly url: string | undefined;
}

/** What is wrong with a photo URL, or `ok`. Exactly one verdict per address, so a fixture triggers one rule. */
export type UrlVerdict = 'ok' | 'MEDIA-URL-SYNTAX' | 'MEDIA-URL-HTTPS' | 'MEDIA-SHARING-PAGE';

/** The verdict on one address, with the service name when it is a sharing page. */
export interface UrlJudgement {
  readonly verdict: UrlVerdict;
  readonly service?: string;
}

/**
 * Judge one photo address by its text alone (D-152: nothing is fetched). In order:
 * 1. MEDIA-URL-SYNTAX: the WHATWG URL parser (the one browsers use) can't read it as an absolute address.
 *    This catches relative paths, protocol-relative `//host/…`, and missing hosts.
 * 2. MEDIA-URL-HTTPS: it reads fine but isn't `https:` (http, javascript, data, file, blob, ...).
 * 3. MEDIA-URL-SYNTAX again, for https addresses the parser is too forgiving about: no `https://`, no
 *    host, backslashes, spaces, or an `@` in the address part (a user name or password, even an empty one).
 * 4. MEDIA-SHARING-PAGE: a known sharing-page pattern (sharing-pages.ts).
 * An empty or blank value is a missing field (STRUCT-REQUIRED-FIELD), not judged here.
 */
export function judgePhotoUrl(text: string): UrlJudgement {
  if (text.trim().length === 0) return { verdict: 'ok' };
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { verdict: 'MEDIA-URL-SYNTAX' };
  }
  if (url.protocol !== 'https:') return { verdict: 'MEDIA-URL-HTTPS' };
  const afterScheme = text.slice('https://'.length);
  const authorityEnd = afterScheme.search(/[/?#]/);
  const authority = authorityEnd === -1 ? afterScheme : afterScheme.slice(0, authorityEnd);
  if (
    /\s/.test(text) ||
    text.includes('\\') ||
    !text.toLowerCase().startsWith('https://') ||
    authority === '' ||
    authority.includes('@') ||
    url.hostname === '' ||
    url.username !== '' ||
    url.password !== ''
  ) {
    return { verdict: 'MEDIA-URL-SYNTAX' };
  }
  const service = sharingPageOf(url);
  return service === undefined ? { verdict: 'ok' } : { verdict: 'MEDIA-SHARING-PAGE', service };
}

/** The verdict alone; see `judgePhotoUrl`. */
export function checkPhotoUrl(text: string): UrlVerdict {
  return judgePhotoUrl(text).verdict;
}

const SYNTAX_MESSAGE =
  'This photo address is not a valid absolute web address (it needs https://, a host, and no user name, password, spaces or backslashes).';
const HTTPS_MESSAGE = 'A photo address must use https://, not another kind of address.';
const sharingMessage = (service: string) =>
  `This is a ${service} page, not a direct image address. Use the image's own address (one that opens the image on its own).`;

function messageFor(judgement: UrlJudgement): string {
  switch (judgement.verdict) {
    case 'MEDIA-URL-SYNTAX':
      return SYNTAX_MESSAGE;
    case 'MEDIA-URL-HTTPS':
      return HTTPS_MESSAGE;
    default:
      return sharingMessage(judgement.service ?? 'sharing');
  }
}

/**
 * Enforce the three media URL rules on a record's image addresses, but only when the record is
 * **published** (the same reading as SAFE-ALT-TEXT, `altTextWhenPublished`): a draft can hold a
 * placeholder address. `isPublished` is judged per record (a nested build-log entry by its own state;
 * blocks are always published). `urlsOf` lists the record's own addresses; nested records check theirs.
 *
 * Like `ruleCheckEach`, one tagged issue is raised per bad address, and the rule ID is kept on the check so
 * the JSON Schema export lists it. (Written out here, not reusing `ruleCheckEach`, because the sharing-page
 * message names the service, so the text differs per address.)
 */
export function mediaUrlsWhenPublished<T extends z.ZodType>(
  schema: T,
  isPublished: (value: z.output<T>) => boolean,
  urlsOf: (value: z.output<T>) => readonly UrlAt[],
): T {
  let result = schema;
  for (const code of ['MEDIA-URL-SYNTAX', 'MEDIA-URL-HTTPS', 'MEDIA-SHARING-PAGE'] as const) {
    const check = z.superRefine<z.output<T>>((value, context) => {
      if (!isPublished(value)) return;
      for (const { path, url } of urlsOf(value)) {
        if (url === undefined) continue;
        const judgement = judgePhotoUrl(url);
        if (judgement.verdict !== code) continue;
        context.addIssue({
          code: 'custom',
          message: tag(code, messageFor(judgement)),
          path: [...path],
        });
      }
    });
    (check._zod.def as { params?: unknown }).params = { rule: code };
    result = result.check(check) as T;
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
