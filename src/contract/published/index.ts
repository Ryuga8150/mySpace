/**
 * The published data shape (modules.md §3: the Contract owns it; D-053, D-059, D-060, D-064, D-136, D-142).
 *
 * The publish pipeline's resolve stage produces ONE JSON document of this shape; the app only reads it. The
 * pipeline writes it to `.generated/public/site.json` (PUBLIC) or `.generated/preview/site.json` (PREVIEW)
 * (`files.ts`), then builds. Each page file carries `site`, `sections`, and only its own slice (D-142).
 *
 * ```
 * {
 *   schemaVersion: 1,
 *   build:    { mode: 'public' | 'preview', origin, sampleData, phase }        // for the SAMPLE DATA / PREVIEW banner
 *   site:     { ownerName, siteTitle, siteDescription, resumeUrl, previewImage, homeLocation, contact }
 *   sections: { home, workbench, timeline, 'beyond-work', 'whats-next' }  // each { path, title, description }
 *   pages: {                                                          // one slice per section page
 *     home:          HomePage        hero (+ derived sub-line), exhibits A–C, teaser, now receipt
 *     workbench:     WorkbenchPage   shelves by status, featured project + build log
 *     timeline:      TimelinePage    rows (roles with case studies, education, projects, trips, moments),
 *                                    derived toolbox
 *     'beyond-work': BeyondWorkPage  trip cards, derived map places, pad thai ledger, score sheet
 *     'whats-next':  WhatsNextPage   tickets by number
 *   },
 *   notFound: NotFoundPage                                            // the 404 view's copy, no address
 *   projects: ProjectPage[]                                           // /projects/<id>
 *   trips:    TripPage[]                                              // /trips/<id>
 *   preview?: { drafts, temp }                                        // PREVIEW only
 * }
 * ```
 *
 * Rules of the shape:
 * - PUBLIC holds published content only and cannot represent a draft or a temp value: there is no `state`
 *   and no `temp` field, and every object is strict. PREVIEW is the same document plus `preview` (the IDs of
 *   the drafts and the temp markers it shows) and `build.mode: 'preview'`.
 * - References are resolved: `EntryRef` is `{ id, type, title, href }`, never a bare ID that needs a lookup.
 * - Every address is a path built from IDs (`addresses.ts`). Anchored entries (role, case study, education,
 *   moment, build-log entry, ticket) carry `anchor` (equal to the ID) and `href` (`/timeline#<id>`, ...).
 *   `href` values, and site-relative or `#fragment` links inside prose, are checked against the document: each
 *   leads to a page here, and each fragment to an anchor on the target (or containing) page.
 * - External addresses (`site.resumeUrl`, `site.contact.*`, every `links[].url`, prose links) are https:// or
 *   mailto: only (`link-url.ts`): never `tel:` (D-010), `http:` or `javascript:`.
 * - `build.origin` is the site's absolute https origin (no path); `absoluteUrl(origin, path)` joins it to a path
 *   for canonical URLs and the sitemap.
 * - Lists are in display order already; the app does not sort, filter or derive anything. The shape
 *   ENFORCES three orders: tickets ascending by number, shelves in the order final cut, rough cut, test
 *   footage, drawer (one per status), and build logs newest first. It does NOT check the Timeline, the Home
 *   teaser or the trip cards (newest first, "now" first): that is the pipeline's job and T5's tests. It
 *   also checks that no entry appears twice on a page and no anchor twice on a page.
 * - JSON only: dates stay as the contract's text (`2024`, `2024-03`, `2024-04-12`, a `{ start, end }` range
 *   whose end may be `now`); photos keep `{ url, alt?, decorative, caption? }`. An absent optional value is
 *   left out, never `null`.
 * - Prose (case-study sections, project why/lessons, trip story, build-log changed/next) is `RichText`
 *   (`rich-text.ts`): a strict JSON tree of paragraph, heading (levels 3-4), list, blockquote, code and
 *   thematicBreak blocks, with text, emphasis, strong, delete, inlineCode, link (https:, mailto: or
 *   site-relative only) and break inline nodes. The pipeline converts the content's Markdown syntax tree
 *   (mdast) into it, dropping raw HTML (T5's checks may report it); there are no images in prose. The app
 *   renders it with plain React elements and never uses dangerouslySetInnerHTML. Plain one-line values
 *   (titles, summaries, labels, headlines, intros) stay strings.
 *
 * A change to this shape is proposed, not made, by T5 or T6 (PCR-m1_foundations).
 */
export * from './addresses.ts';
export * from './files.ts';
export * from './primitives.ts';
export * from './link-url.ts';
export * from './order.ts';
export * from './rich-text.ts';
export * from './entries.ts';
export * from './site.ts';
export * from './home.ts';
export * from './workbench.ts';
export * from './timeline.ts';
export * from './beyond-work.ts';
export * from './whats-next.ts';
export * from './project-page.ts';
export * from './trip-page.ts';
export * from './document.ts';
export { checkIntegrity, checkPublicMedia } from './rules.ts';
