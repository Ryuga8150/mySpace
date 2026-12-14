/**
 * Known sharing-page links (MEDIA-SHARING-PAGE, content-model.md §7 · D-152).
 *
 * A sharing page is a web page *about* an image (a viewer, a folder, a sign-in wall), not the image file
 * itself, so it can't go in an `<img>`. mySpace never fetches anything, so this is a pattern check on the
 * address text only: no network call, no allow-list of "good" hosts. A host that isn't listed here is
 * assumed to be a direct image address; whether it really loads is a warning in the pipeline, not here.
 *
 * To add a service, add one entry to `SHARING_PAGES`. Each entry says which hosts it covers (and every
 * subdomain of them) and, for services that also serve direct images, which addresses are page links.
 *
 * What is matched, so a pattern can't be dodged by spelling:
 * - the host is lower-cased by the URL parser, and one trailing dot (`drive.google.com.`) is removed;
 * - the path is percent-decoded (`/%66ile/` is `/file/`); if it can't be decoded the raw path is used;
 * - hosts that are known to serve the file itself (`DIRECT_HOSTS`) are never flagged.
 */
export interface SharingPagePattern {
  /** Names the service in the error text ("This is a Dropbox page, ..."). */
  readonly service: string;
  /** True when this address is a sharing page of the service. */
  readonly matches: (target: SharingTarget) => boolean;
}

/** An address as the patterns see it: normalised host and decoded path. */
export interface SharingTarget {
  readonly host: string;
  readonly path: string;
  readonly query: URLSearchParams;
}

/** Hosts (and all their subdomains) that serve the image file itself, even under a sharing host. */
const DIRECT_HOSTS: readonly string[] = [
  'dl.dropbox.com',
  'dropboxusercontent.com',
  'drive.usercontent.google.com',
  'googleusercontent.com',
];

const underHost = (host: string, name: string) => host === name || host.endsWith(`.${name}`);

/** The host or any subdomain of it. */
const onHost = (target: SharingTarget, ...hosts: readonly string[]) =>
  hosts.some((name) => underHost(target.host, name));

const startsWithAny = (path: string, prefixes: readonly string[]) =>
  prefixes.some((prefix) => path.startsWith(prefix));

/** Drops a Google Workspace (`/a/<domain>`) or account (`/u/<n>`) prefix, so `/a/x.com/file/d/…` is `/file/d/…`. */
function withoutAccountPrefix(path: string): string {
  const parts = path.split('/');
  if ((parts[1] === 'a' || parts[1] === 'u') && parts.length > 2) {
    return `/${parts.slice(3).join('/')}`;
  }
  return path;
}

export const SHARING_PAGES: readonly SharingPagePattern[] = [
  {
    // Everything on drive.google.com is a page (/file/d/<id>/view, /open?id=, folders, the bare root, with
    // or without a Workspace or account prefix) except the two address forms that return the file itself.
    service: 'Google Drive',
    matches: (target) =>
      onHost(target, 'drive.google.com') &&
      !startsWithAny(withoutAccountPrefix(target.path), ['/uc', '/thumbnail']),
  },
  {
    // Docs, Sheets, Slides and Forms all live on docs.google.com.
    service: 'Google Docs',
    matches: (target) => onHost(target, 'docs.google.com'),
  },
  {
    // Google Photos has no direct image pages; share and album links, and the short links.
    service: 'Google Photos',
    matches: (target) => onHost(target, 'photos.google.com', 'photos.app.goo.gl'),
  },
  {
    // File pages (/s/…, /scl/fi/…) are direct only with raw=1 or dl=1; folder pages never are.
    service: 'Dropbox',
    matches: (target) => {
      if (!onHost(target, 'dropbox.com')) return false;
      const filePage = startsWithAny(target.path, ['/s/', '/scl/fi/']);
      return !(filePage && (target.query.get('raw') === '1' || target.query.get('dl') === '1'));
    },
  },
  {
    // Personal OneDrive, short links, and OneDrive for Business / SharePoint (<tenant>.sharepoint.com).
    service: 'OneDrive or SharePoint',
    matches: (target) => onHost(target, '1drv.ms', 'onedrive.live.com', 'sharepoint.com'),
  },
  {
    service: 'iCloud shared album',
    matches: (target) =>
      onHost(target, 'share.icloud.com') ||
      (onHost(target, 'icloud.com') && startsWithAny(target.path, ['/sharedalbum'])),
  },
];

function decoded(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/** The service whose sharing page this address is, or undefined for anything else. */
export function sharingPageOf(url: URL): string | undefined {
  const host = url.hostname.endsWith('.') ? url.hostname.slice(0, -1) : url.hostname;
  if (DIRECT_HOSTS.some((name) => underHost(host, name))) return undefined;
  const target: SharingTarget = { host, path: decoded(url.pathname), query: url.searchParams };
  return SHARING_PAGES.find((pattern) => pattern.matches(target))?.service;
}
