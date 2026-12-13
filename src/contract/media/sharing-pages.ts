/**
 * Known sharing-page links (MEDIA-SHARING-PAGE, content-model.md §7 · D-152).
 *
 * A sharing page is a web page *about* an image (a viewer, a folder, a sign-in wall), not the image file
 * itself, so it can't go in an `<img>`. mySpace never fetches anything, so this is a pattern check on the
 * address text only: no network call, no allow-list of "good" hosts. A host that isn't listed here is
 * assumed to be a direct image address; whether it really loads is a warning in the pipeline, not here.
 *
 * To add a service, add one entry to `SHARING_PAGES`. Each entry says which host(s) it covers and, for
 * hosts that also serve direct images, which paths are the page links. Paths are matched on the parsed
 * address (so case in the host and `%`-escapes in the path are already normalised).
 */
export interface SharingPagePattern {
  /** Shown to the owner in documentation and tests; not part of the error text. */
  readonly service: string;
  /** True when this parsed address is a sharing page of the service. */
  readonly matches: (url: URL) => boolean;
}

const startsWithAny = (path: string, prefixes: readonly string[]) =>
  prefixes.some((prefix) => path.startsWith(prefix));

/** Matches the host exactly, with or without a leading `www.`. */
const onHost = (url: URL, ...hosts: readonly string[]) =>
  hosts.some((host) => url.hostname === host || url.hostname === `www.${host}`);

const flag = (url: URL, name: string, value: string) => url.searchParams.get(name) === value;

export const SHARING_PAGES: readonly SharingPagePattern[] = [
  {
    // /file/d/<id>/view, /open?id=<id>, folders and folder views. `/uc?export=view` is left alone: it
    // answers with the file itself.
    service: 'Google Drive',
    matches: (url) =>
      onHost(url, 'drive.google.com') &&
      startsWithAny(url.pathname, ['/file/', '/open', '/drive/', '/folderview', '/u/']),
  },
  {
    // Docs, Sheets, Slides and Forms all live on docs.google.com.
    service: 'Google Docs',
    matches: (url) => onHost(url, 'docs.google.com'),
  },
  {
    // Google Photos has no direct image pages; share and album links, and the short links.
    service: 'Google Photos',
    matches: (url) => onHost(url, 'photos.google.com', 'photos.app.goo.gl'),
  },
  {
    // File pages (/s/…, /scl/fi/…) are direct only with raw=1 or dl=1; folder pages never are.
    service: 'Dropbox',
    matches: (url) => {
      if (!onHost(url, 'dropbox.com')) return false;
      const filePage = startsWithAny(url.pathname, ['/s/', '/scl/fi/']);
      return !(filePage && (flag(url, 'raw', '1') || flag(url, 'dl', '1')));
    },
  },
  {
    service: 'OneDrive',
    matches: (url) => onHost(url, '1drv.ms', 'onedrive.live.com'),
  },
  {
    service: 'iCloud shared albums',
    matches: (url) =>
      (onHost(url, 'icloud.com') && startsWithAny(url.pathname, ['/sharedalbum'])) ||
      onHost(url, 'share.icloud.com'),
  },
];

/** The service whose sharing page this address is, or undefined for anything else. */
export function sharingPageOf(url: URL): string | undefined {
  return SHARING_PAGES.find((pattern) => pattern.matches(url))?.service;
}
