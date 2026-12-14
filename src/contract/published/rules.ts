import type { z } from 'zod';
import { judgePhotoUrl } from '../media/url-rules.ts';
import { hasAltOrIsDecorative } from '../media/alt-text.ts';
import { SECTION_IDS, SECTION_PATHS, projectPath, splitHref, tripPath } from './addresses.ts';

/**
 * Whole-document checks for the published data. They run on the finished document, after every field has
 * its own shape. They do not repeat content checks (those ran in the pipeline's check stage); they make
 * sure the document hangs together, so the app never meets a link or an anchor that leads nowhere.
 */

type Path = (string | number)[];
type Context = z.core.$RefinementCtx;

/** Visit every object in a JSON value, with its path. */
function visitObjects(
  value: unknown,
  path: Path,
  visit: (object: Record<string, unknown>, path: Path) => void,
): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => visitObjects(item, [...path, index], visit));
  } else if (typeof value === 'object' && value !== null) {
    const object = value as Record<string, unknown>;
    visit(object, path);
    for (const [key, child] of Object.entries(object)) visitObjects(child, [...path, key], visit);
  }
}

/** What the integrity check reads from a document (a structural view, so it fits both PUBLIC and PREVIEW). */
interface Document {
  pages: Record<string, { meta: { path: string; title: string; description: string } }>;
  sections: Record<string, { path: string; title: string; description: string }>;
  projects: { meta: { path: string }; project: { id: string } }[];
  trips: { meta: { path: string }; trip: { id: string } }[];
}

/**
 * - each section slice has the address the address table gives it, and the same metadata as `sections`;
 * - project and trip IDs are unique, so each has one page;
 * - every `href` anywhere in the document points to a page of the document, and its fragment (if any) is
 *   an anchor on that page.
 */
export function checkIntegrity(doc: Document, context: Context): void {
  const issue = (path: Path, message: string) =>
    context.addIssue({ code: 'custom', message, path });

  const pagePaths = new Map<string, Path>();
  const addPage = (path: string, where: Path) => {
    if (pagePaths.has(path)) issue(where, `Two pages share the address ${path}.`);
    else pagePaths.set(path, where);
  };

  for (const section of SECTION_IDS) {
    const slice = doc.pages[section];
    const registered = doc.sections[section];
    if (slice === undefined || registered === undefined) continue;
    const expected = SECTION_PATHS[section];
    if (slice.meta.path !== expected) {
      issue(['pages', section, 'meta', 'path'], `The ${section} page lives at ${expected}.`);
    }
    if (
      registered.path !== slice.meta.path ||
      registered.title !== slice.meta.title ||
      registered.description !== slice.meta.description
    ) {
      issue(
        ['sections', section],
        `The ${section} entry in "sections" must equal that page's metadata.`,
      );
    }
    addPage(expected, ['pages', section]);
  }
  doc.projects.forEach((page, index) => {
    if (page.meta.path !== projectPath(page.project.id)) return; // reported by the page itself
    addPage(page.meta.path, ['projects', index]);
  });
  doc.trips.forEach((page, index) => {
    if (page.meta.path !== tripPath(page.trip.id)) return;
    addPage(page.meta.path, ['trips', index]);
  });

  // Anchors, by page: every `anchor` in a page's slice belongs to that page, and is unique on it.
  const anchors = new Map<string, Set<string>>();
  const collect = (path: string, slice: unknown, where: Path) => {
    const found = new Set<string>();
    visitObjects(slice, where, (object, at) => {
      if (typeof object.anchor !== 'string') return;
      if (found.has(object.anchor)) {
        issue([...at, 'anchor'], `The anchor #${object.anchor} appears twice on ${path}.`);
      }
      found.add(object.anchor);
    });
    anchors.set(path, found);
  };
  for (const section of SECTION_IDS)
    collect(SECTION_PATHS[section], doc.pages[section], ['pages', section]);
  doc.projects.forEach((page, index) => collect(page.meta.path, page, ['projects', index]));
  doc.trips.forEach((page, index) => collect(page.meta.path, page, ['trips', index]));

  /** The address of the page a path inside the document belongs to, if any. */
  const containingPage = (where: Path): string | undefined => {
    const [group, key] = where;
    if (group === 'pages' && typeof key === 'string')
      return SECTION_PATHS[key as keyof typeof SECTION_PATHS];
    if (group === 'projects' && typeof key === 'number') return doc.projects[key]?.meta.path;
    if (group === 'trips' && typeof key === 'number') return doc.trips[key]?.meta.path;
    return undefined;
  };

  /** Check that an address (`/page`, `/page#anchor`, or `#anchor` on the containing page) leads somewhere. */
  const checkTarget = (target: string, containing: string | undefined, at: Path) => {
    const split = splitHref(target);
    const path = split.path === '' ? containing : split.path;
    const known = path === undefined ? undefined : anchors.get(path);
    if (path === undefined || !pagePaths.has(path) || known === undefined) {
      issue(at, `This address points to ${path ?? target}, which is not a page in this document.`);
    } else if (split.fragment !== undefined && !known.has(split.fragment)) {
      issue(at, `This address points to #${split.fragment}, which is not an anchor on ${path}.`);
    }
  };

  visitObjects(doc, [], (object, where) => {
    if (typeof object.href === 'string') checkTarget(object.href, undefined, [...where, 'href']);
    // Site-relative links and bare fragments inside prose (rich text) resolve like addresses do.
    if (
      object.type === 'link' &&
      typeof object.url === 'string' &&
      (object.url.startsWith('/') || object.url.startsWith('#'))
    ) {
      checkTarget(object.url, containingPage(where), [...where, 'url']);
    }
  });
}

/**
 * PUBLIC only: every photo's address is an https address that is not a sharing page, and every photo has alt
 * text unless it is marked decorative (the same rules the pipeline checks on published content, D-152). A
 * photo is any object with a `decorative` flag; a diagram is an object with a `url` and a `description`.
 * PREVIEW skips this, because a draft may still hold a placeholder.
 */
export function checkPublicMedia(doc: unknown, context: Context): void {
  visitObjects(doc, [], (object, where) => {
    const isPhoto = 'decorative' in object;
    const isDiagram = !isPhoto && typeof object.description === 'string' && 'url' in object;
    if (!isPhoto && !isDiagram) return;
    if (typeof object.url === 'string') {
      const verdict = judgePhotoUrl(object.url).verdict;
      if (verdict !== 'ok' || object.url.trim() === '') {
        context.addIssue({
          code: 'custom',
          message: `A public photo address must be a direct https address (${verdict}).`,
          path: [...where, 'url'],
        });
      }
    }
    if (isPhoto) {
      const alt = typeof object.alt === 'string' ? object.alt : undefined;
      const photo = { url: String(object.url), alt, decorative: object.decorative === true };
      if (!hasAltOrIsDecorative(photo)) {
        context.addIssue({
          code: 'custom',
          message: 'A public photo needs alt text unless it is marked decorative.',
          path: [...where, 'alt'],
        });
      }
    }
  });
}
