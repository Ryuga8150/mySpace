import { published } from '../contract/index.ts';
import { placeOf, addressLeadsSomewhere, buildAddressBook } from './address-book.ts';
import { blocksNamed, type ContentSet, type EntryItem } from './content-set.ts';
import { isPhoneScheme } from './phone.ts';
import { convertProse } from './prose.ts';
import type { Finding } from './types.ts';

/** The fields of each entry type that are written as Markdown prose. */
export const PROSE_FIELDS = {
  'case-study': ['problem', 'myPart', 'constraints', 'outcomeDetail', 'whatIdDoDifferently'],
  project: ['whyIBuiltIt', 'lessons'],
  'build-log-entry': ['changed', 'next'],
  trip: ['story'],
} as const;

export function proseFieldsOf(item: EntryItem): { field: string; text: string }[] {
  const fields: readonly string[] =
    PROSE_FIELDS[item.entry.type as keyof typeof PROSE_FIELDS] ?? [];
  const record = item.entry as unknown as Record<string, unknown>;
  return fields.flatMap((field) => {
    const value = record[field];
    return typeof value === 'string' && value.length > 0 ? [{ field, text: value }] : [];
  });
}

interface LinkRef {
  readonly url: string;
  readonly file: string;
  readonly path: readonly (string | number)[];
}

/** The external addresses a published record holds outside its prose: `links`, résumé and contact links. */
function addressFields(set: ContentSet): LinkRef[] {
  const refs: LinkRef[] = [];
  for (const item of set.entries) {
    if (item.entry.state !== 'published') continue;
    item.entry.links.forEach((link, index) =>
      refs.push({ url: link.url, file: item.file, path: ['links', index, 'url'] }),
    );
  }
  for (const { block, file } of blocksNamed(set, 'site-settings')) {
    refs.push({ url: block.resumeUrl, file, path: ['resumeUrl'] });
  }
  for (const { block, file } of blocksNamed(set, 'contact-links')) {
    for (const key of ['email', 'linkedin', 'github', 'leetcode'] as const) {
      refs.push({ url: block[key], file, path: [key] });
    }
  }
  return refs;
}

/**
 * Link addresses and prose. The contract accepts any web address; the published data holds only https:
 * and mailto: addresses (never http:, javascript: or tel:, D-010), so an address outside that set would
 * fail at resolve. It is reported here as LINK-URL-SYNTAX (a phone scheme belongs to SAFE-PHONE-LIKE).
 * Prose is read the way resolve reads it: a link whose address is refused is an error, a site link must
 * lead to a page or anchor that exists (REF-UNRESOLVED), and raw HTML and images are reported as warnings.
 */
export function linkFindings(set: ContentSet): Finding[] {
  const findings: Finding[] = [];
  for (const ref of addressFields(set)) {
    if (isPhoneScheme(ref.url) || published.isPublicLinkUrl(ref.url)) continue;
    findings.push({
      code: 'LINK-URL-SYNTAX',
      severity: 'error',
      message: `The link address "${ref.url}" is not allowed. A published link starts with https:// or mailto:.`,
      file: ref.file,
      path: ref.path,
    });
  }

  const book = buildAddressBook(set);
  for (const item of set.entries) {
    if (item.entry.state !== 'published') continue;
    const page = placeOf(item)?.page;
    for (const { field, text } of proseFieldsOf(item)) {
      const result = convertProse(text);
      for (const finding of result.findings) {
        findings.push({ ...finding, file: item.file, path: [field] });
      }
      for (const url of result.links) {
        if (
          (url.startsWith('/') || url.startsWith('#')) &&
          !addressLeadsSomewhere(book, url, page)
        ) {
          findings.push({
            code: 'REF-UNRESOLVED',
            severity: 'error',
            message: `The link "${url}" in the text of "${item.entry.id}" does not lead to a page or an entry on this site.`,
            file: item.file,
            path: [field],
          });
        }
      }
    }
  }
  return findings;
}

/** Every external https address in published content that WARN-LINK-UNREACHABLE may try. Photos never. */
export function externalLinks(set: ContentSet): LinkRef[] {
  const refs = addressFields(set).filter((ref) => ref.url.toLowerCase().startsWith('https://'));
  for (const item of set.entries) {
    if (item.entry.state !== 'published') continue;
    for (const { field, text } of proseFieldsOf(item)) {
      for (const url of convertProse(text).links) {
        if (url.toLowerCase().startsWith('https://'))
          refs.push({ url, file: item.file, path: [field] });
      }
    }
  }
  return refs;
}

/** The part of `fetch` the link check needs, so tests pass a fake and nothing touches the network. */
export type LinkFetch = (
  url: string,
  init: { method: 'HEAD' | 'GET'; signal: AbortSignal; redirect: 'follow' },
) => Promise<{ status: number }>;

export interface LinkCheckOptions {
  readonly fetch: LinkFetch;
  readonly timeoutMs?: number;
}

async function reachable(url: string, options: LinkCheckOptions): Promise<boolean> {
  for (const method of ['HEAD', 'GET'] as const) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 8000);
    try {
      const response = await options.fetch(url, {
        method,
        signal: controller.signal,
        redirect: 'follow',
      });
      if (response.status < 400) return true;
    } catch {
      // Try the next method, then report the link as unreachable.
    } finally {
      clearTimeout(timer);
    }
  }
  return false;
}

/**
 * WARN-LINK-UNREACHABLE: tries each external link once (a HEAD request, then a GET if that fails) and warns
 * about the ones that don't answer. Never an error: whether a link is live never blocks publishing (D-055).
 * Only the local `--check-links` flag runs this; CI never does (the network is not part of a build).
 */
export async function unreachableLinkWarnings(
  links: readonly LinkRef[],
  options: LinkCheckOptions,
): Promise<Finding[]> {
  const unique = [...new Map(links.map((ref) => [ref.url, ref])).values()];
  const findings: Finding[] = [];
  for (const ref of unique) {
    if (!(await reachable(ref.url, options))) {
      findings.push({
        code: 'WARN-LINK-UNREACHABLE',
        severity: 'warning',
        message: `The link ${ref.url} did not answer just now. Check it still works.`,
        file: ref.file,
        path: ref.path,
      });
    }
  }
  return findings;
}
