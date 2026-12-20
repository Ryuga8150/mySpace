/**
 * The announcements interface (modules.md §8, D-092): Navigation tells whoever is listening that a page was
 * viewed or an entry was opened. It is NOT a generic event bus: there are exactly these two announcements,
 * each with its own typed method, and adding one is a deliberate change to the table in modules.md §8.
 *
 * In v1 nothing listens (D-147). Navigation still sends both, so analytics can be added later without
 * changing the core, and removing every listener breaks nothing: a listener that throws is cut off from the
 * visitor, and sending with no listener does nothing.
 */

/** *Page viewed*: the page loaded, and every page navigation after it (a tab, a project or trip page, Back or Forward). */
export interface PageViewed {
  /** The page's canonical address (`https://origin/workbench`), never with a fragment. */
  readonly address: string;
}

/** *Entry opened*: only an in-place expansion (a case study or build-log entry), never a page. */
export interface EntryOpened {
  readonly entryId: string;
  /** The canonical address of the page that contains the entry. */
  readonly page: string;
}

/** A listener hears either announcement, or both. */
export interface AnnouncementListener {
  readonly pageViewed?: (announcement: PageViewed) => void;
  readonly entryOpened?: (announcement: EntryOpened) => void;
}

const listeners = new Set<AnnouncementListener>();

/** Start listening. Returns the function that stops. (Nothing calls this in v1: analytics is not built.) */
export function listenToAnnouncements(listener: AnnouncementListener): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/**
 * Navigation sends this once for the page a visitor loads and once for every page navigation after it, but only
 * for a page that has a canonical address (not the 404): the address sent is the one the page itself declares.
 */
export function announcePageViewed(address: string): void {
  for (const listener of [...listeners]) {
    try {
      listener.pageViewed?.({ address });
    } catch {
      // A broken listener must never reach the visitor or stop the others.
    }
  }
}

/** Navigation sends this when an entry is opened in place (and not when it is closed). */
export function announceEntryOpened(entryId: string, page: string): void {
  for (const listener of [...listeners]) {
    try {
      listener.entryOpened?.({ entryId, page });
    } catch {
      // As above.
    }
  }
}
