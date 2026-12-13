import { published } from '../contract/index.ts';
import type { ContentSet, EntryItem } from './content-set.ts';

/**
 * Every page address of the site and the anchors on it, worked out from the entries (content-model.md §4.1,
 * overview.md §6). Used to check that a site link written in prose leads somewhere, and to say which page a
 * piece of prose belongs to.
 */
export type AddressBook = ReadonlyMap<string, ReadonlySet<string>>;

/** The page an entry lives on, and the anchor on that page (none for a project or a trip, which are pages). */
export function placeOf(item: EntryItem): { page: string; anchor?: string } | undefined {
  const { entry } = item;
  switch (entry.type) {
    case 'project':
      return { page: published.projectPath(entry.id) };
    case 'trip':
      return { page: published.tripPath(entry.id) };
    case 'ticket':
      return { page: published.SECTION_PATHS['whats-next'], anchor: entry.id };
    case 'build-log-entry':
      return item.projectId === undefined
        ? undefined
        : { page: published.projectPath(item.projectId), anchor: entry.id };
    default:
      return { page: published.SECTION_PATHS.timeline, anchor: entry.id };
  }
}

/** The pages and anchors the published entries make. Pass `includeDrafts` for a preview. */
export function buildAddressBook(set: ContentSet, includeDrafts = false): AddressBook {
  const book = new Map<string, Set<string>>();
  for (const path of Object.values(published.SECTION_PATHS)) book.set(path, new Set());
  for (const item of set.entries) {
    if (!includeDrafts && item.entry.state !== 'published') continue;
    const place = placeOf(item);
    if (place === undefined) continue;
    const anchors = book.get(place.page) ?? new Set<string>();
    if (place.anchor !== undefined) anchors.add(place.anchor);
    book.set(place.page, anchors);
  }
  return book;
}

/** True when a site address (`/page`, `/page#anchor` or `#anchor` on `containingPage`) leads somewhere. */
export function addressLeadsSomewhere(
  book: AddressBook,
  address: string,
  containingPage: string | undefined,
): boolean {
  const { path, fragment } = published.splitHref(address);
  const page = path === '' ? containingPage : path;
  if (page === undefined) return false;
  const anchors = book.get(page);
  if (anchors === undefined) return false;
  return fragment === undefined || anchors.has(fragment);
}
