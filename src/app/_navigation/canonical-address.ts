import { absoluteUrl } from '@/contract/published/addresses.ts';

/**
 * Canonical addresses (Navigation module, modules.md §5). One form for every page, everywhere it is written:
 * the page's `<link rel="canonical">`, `og:url`, the sitemap and the *page viewed* announcement. The form is
 * the site origin plus the page's path with no trailing slash, and Home is the bare origin. (Next writes
 * Home's canonical without the slash whatever it is given, so the sitemap follows that form.)
 *
 * Client-safe: it imports only the contract's addresses (no data loader, no Node).
 */

/** A page's path in its one form: no trailing slash, except Home's `/`. */
export function normalisePath(path: string): string {
  const trimmed = path.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

/** The canonical address of a page: `https://origin` for Home, `https://origin/workbench` for the rest. */
export function canonicalAddress(origin: string, path: string): string {
  const clean = normalisePath(path);
  const address = absoluteUrl(origin, clean);
  return clean === '/' ? address.slice(0, -1) : address;
}

let siteOrigin: string | undefined;

/** The root layout hands Navigation the published origin once, when the page's scripts start. */
export function setSiteOrigin(origin: string): void {
  siteOrigin = origin;
}

/**
 * The canonical address of the page the browser is showing now, without any fragment. It uses the published
 * origin; the address bar's own origin is used only when none was given (a test page, or before the scripts
 * started), because a preview host is not where the page is canonical.
 */
export function currentPageAddress(): string {
  const { pathname, origin } = window.location;
  if (siteOrigin !== undefined) return canonicalAddress(siteOrigin, pathname);
  const clean = normalisePath(pathname);
  return clean === '/' ? origin : `${origin}${clean}`;
}
