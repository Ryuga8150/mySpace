# Requirements

> **Status:** Approved · **Planning step:** 3 · **Last updated:** 2026-12-13
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 3 was approved (D-035 to D-046).
> - 2026-12-12: Added NFR-PRIV-03 and NFR-MAINT-02 after Step 4 was approved (D-055, D-056).
> - 2026-12-12: Step 5 (pure single-page app, D-061 to D-063, D-067): relaxed FR-GLB-09, amended NFR-SEO-01, added FR-GLB-11 and FR-GLB-12, added a release-gate note to NFR-PERF-02.
> - 2026-12-12: Step 6 (D-078, D-079, D-082, D-083): NFR-PERF-02 relabelled as an optimisation target (not a gate); the D-067 note replaced and moved below the table, where it no longer breaks the rows; amended FR-GLB-02, FR-GLB-07, FR-GLB-08, FR-GLB-11 and FR-HOME-03.
> - 2026-12-12: Step 7 (D-094, D-098): NFR-MAINT-01 gains an automated check; FR-HOME-04's teaser count set.
> - 2026-12-12: Step 10 (D-136, D-142, D-146, D-147): FR-GLB-09 now requires a real HTTP 404; FR-GLB-11 sends the *page viewed* announcement (counting deferred); NFR-PERF-02's measurement window and transfer definition made explicit (intent unchanged); the release-gate note clarified. NFR-PERF-01 and NFR-PRIV-01 unchanged.
> - 2026-12-13: M1 (D-152): NFR-PRIV-03 rewritten for externally hosted media. The owner prepares photos before publishing; the site no longer processes them.

Testable requirements for **v1**, derived from [scope-and-releases.md](scope-and-releases.md). Each
requirement has an ID, one "must" sentence, acceptance checks, at least one verification method, and a
trace to the core objectives (D-035). Nothing here adds scope. A feature not in v1 scope has no
requirement here.

Decisions behind these requirements: D-036 accessibility · D-037 performance · D-038 devices · D-039
analytics · D-040 timeline · D-041 tidy mode · D-042 résumé link · D-043 link previews ·
D-044 maintainability · D-045 "How I cut it" · D-046 entry addresses. See [../decisions.md](../decisions.md).

## Verification methods
Every requirement names at least one.
| Code | Method |
|---|---|
| **AUTO** | Automated check (accessibility scan, link check, metadata or size check) |
| **LAB** | Lab measurement under the test profile (see NFR-PERF-01) |
| **MAN** | Manual test: keyboard, touch, screen reader, browser and device |
| **INSP** | Inspection or review of pages or files against the requirement |
| **CONT** | Item on the pre-launch content checklist |

## Functional requirements
Abbreviations: **J1** who you are · **J2** proof · **J3** contact and résumé · **J4** life beyond work ·
**ID** identity (decorative). **Desktop first screen** means a 1366 × 768 window.

### Global
| ID | Must | Acceptance checks | Verify | Serves |
|---|---|---|---|---|
| FR-GLB-01 | Every page shows five index-card tabs: Home, Workbench, Timeline, Beyond Work, What's Next | Present on every page, including the 404 · the current tab is marked visually and for screen readers · every tab works with keyboard and touch, and no section is hidden on mobile | MAN, INSP | J1–J4 |
| FR-GLB-02 | A tidy/résumé mode toggle on every page | One action to switch on or off, and its state is announced · when on, scraps are hidden, items straightened and all record content kept · persists for the browser tab as defined in D-041 · handwriting switches to the body font and textures are removed · every record component stays understandable (D-078) | MAN | J2, J3 |
| FR-GLB-03 | The résumé PDF can be reached in one action from every page | "Résumé (PDF)" in the header of every page and in the Home hero, prominent in tidy mode · opens the public, phone-free Drive PDF in a new tab without sign-in · nothing embedded | MAN, CONT | J3 |
| FR-GLB-04 | Contact links: email, LinkedIn, GitHub, LeetCode | On Home and in every footer · each link resolves to the verified account · no phone number anywhere | AUTO, CONT | J3 |
| FR-GLB-05 | Every section and every entry has a lasting address (D-046) | Opening any section or entry address directly, or after a refresh, shows that content · adding content never changes existing addresses | MAN, AUTO | J2 |
| FR-GLB-06 | A footer on every page with contact links, a local-time clock and a postmark | The clock shows Asia/Kolkata time as `HH:MM:SS IST` (24-hour) and updates once a second · it isn't read out repeatedly by screen readers | MAN, INSP | ID |
| FR-GLB-07 | Scraps settle into place as they scroll into view | No layout shift (counts toward CLS) · off under reduced motion · never covers record content · settles once per section per browser tab; refreshing or revisiting in the same tab shows the final state (D-079) | LAB, MAN, INSP | ID |
| FR-GLB-08 | Scrap rotation and offset come from each entry's ID | The same entry in the same context looks the same on every visit (D-083) · a new entry needs no manual layout | INSP | ID |
| FR-GLB-09 | A custom 404 view in the site's style | Shown for any unknown address, with links to Home and the sections · marked not-for-indexing. Unknown addresses return a real **HTTP 404** status with this view (D-136). | MAN, INSP, AUTO | ID |
| FR-GLB-10 | A short message for developers in the browser console | Visible in the console · no personal data beyond public links | INSP | ID |
| FR-GLB-11 | In-app navigation follows D-062 | **Page navigation** updates title, description and canonical address, moves focus to the main heading and announces it, adds one history step and sends the *page viewed* announcement (counting deferred, D-147) · **opening or closing a case study or build-log entry** updates only the fragment, keeps the page's canonical address, and adds no history step · **direct fragment navigation** opens the page and reveals, expands and focuses the entry · **back and forward** restore the same entry state and scroll position · page navigation uses a 150 ms fade, off under reduced motion (D-079) | MAN, AUTO | J1–J4 |
| FR-GLB-12 | A no-script fallback (D-063) | With scripts off, the visitor sees the owner's name, one line, contact links and the résumé link · it doesn't need to show the full portfolio | MAN | J3 |

### Home
| ID | Must | Acceptance checks | Verify | Serves |
|---|---|---|---|---|
| FR-HOME-01 | Hero: identity line, sub-line (name · role · company · city), real photo | The photo has alt text · three actions: see my work → Workbench, résumé → PDF, say hi → contact | INSP, CONT | J1, J3 |
| FR-HOME-02 | Exhibits A–C straight after the hero | The top of Exhibit A is visible without scrolling in the desktop first screen; on mobile the exhibits follow the hero directly · each leads with its result and links to the full entry · A = work outcome, B = project, C = academic highlight | MAN, INSP | J2 |
| FR-HOME-03 | A red-pen circle draws itself around Exhibit A's key result | Draws once per browser tab, including across refresh (D-079) · a still circle under reduced motion · hidden in tidy mode · the key result is also emphasised in text | MAN | ID |
| FR-HOME-04 | A timeline teaser | Shows the most recent entries, newest first, up to three of the most recent published Timeline entries, following the Timeline's ordering and track rules (D-098) · links to the Timeline | INSP | J2 |
| FR-HOME-05 | A "Now" receipt | Lines for building, learning, next trip, playing or eating · real content only | CONT | J1, J4 |

### Workbench
| ID | Must | Acceptance checks | Verify | Serves |
|---|---|---|---|---|
| FR-WB-01 | Shelves by status: final cut, rough cut, test footage, the drawer | Status appears as a text label · empty shelves are hidden · only genuine projects (D-030) | INSP, CONT | J2 |
| FR-WB-02 | Project cards | Show title, pitch, status, dates, stack tags · repo and demo links only where real ones exist | INSP, AUTO | J2 |
| FR-WB-03 | A detail page for each project | Why it was built, stack, links, media, lessons · rough cuts show progress · drawer items show a cause of death **when one is meaningful (optional)** | INSP | J2 |
| FR-WB-04 | Projects built from a course are labelled | A "built while learning" label plus an "+ added" line saying what was added | INSP, CONT | J2 |
| FR-WB-05 | A featured project with a build log | Dated entries (what changed, what's next), newest first · the portfolio itself is listed as a rough cut | INSP | J2 |

### Timeline
| ID | Must | Acceptance checks | Verify | Serves |
|---|---|---|---|---|
| FR-TL-01 | A chronological edit list | Newest first · every entry shows date or range, track label as text, title and one-liner · all tracks included, with travel and life as compact one-liners | INSP | J2 |
| FR-TL-02 | Roles open into case studies, in place | Summary and outcome first · opens and closes by keyboard, with the open state announced · **expanding updates the address bar to that case study's address, closing restores the Timeline address, and neither adds browser history steps** · a shared, refreshed or directly opened case-study address shows the Timeline with that case study expanded and scrolled into view | MAN | J2 |
| FR-TL-03 | Case study structure | Summary and outcome, problem, my part, constraints and trade-offs, outcome, skills, "what I'd do differently" · an optional redrawn diagram with a text description | INSP | J2 |
| FR-TL-04 | Education chapter | Institution, degree, dates, CGPA, highlights | INSP, CONT | J2 |
| FR-TL-05 | Skills shown in context | Per role and case study, plus a toolbox receipt · never a skills grid or progress bars | INSP | J2 |

Content guideline (not a technical constraint): a role normally has **2–4 case studies**, but the site
must display a role correctly with any number, including none.

### Beyond Work
| ID | Must | Acceptance checks | Verify | Serves |
|---|---|---|---|---|
| FR-BW-01 | Trip cards open trip pages | Places, dates, short story, field-note one-liners, photos with alt text · a photo cover | INSP, CONT | J4 |
| FR-BW-02 | Pad thai ledger and badminton score sheet | Real content only | CONT | J4 |
| FR-BW-03 | Torn map of places visited | A static illustration · places also listed as text | INSP | J4 |

### What's Next
| ID | Must | Acceptance checks | Verify | Serves |
|---|---|---|---|---|
| FR-WN-01 | Main quest and side quest tickets | Each has title, status, priority and one-liner · each ticket has an anchor address (D-046) | INSP, MAN | J1 |
| FR-WN-02 | Ticket closure | Closed tickets link to the entry that closed them · tickets that never close by design are labelled | INSP, AUTO | J1, J2 |

## Non-functional requirements
| ID | Must | Acceptance checks | Verify |
|---|---|---|---|
| NFR-A11Y-01 | WCAG 2.2 AA for the record layer and every control | Automated checks on every page type report no errors · manual keyboard-only pass of every page and interaction · manual screen-reader pass on one desktop and one mobile screen reader · **no known AA violations at launch**. Automated checks alone are never enough to pass. | AUTO, MAN |
| NFR-A11Y-02 | Material meanings also appear as text | Every tape, staple, highlighter and circle meaning has a text equivalent in the record layer | INSP, MAN |
| NFR-A11Y-03 | Readable, operable, calm | Essential text is never handwriting-only at small sizes · keyboard focus always visible · reduced motion turns off all animation | MAN, INSP |
| NFR-PERF-01 | Core Web Vitals at "good" | **Launch gate (lab):** every section page, cold cache, under the test profile (mid-range Android phone emulation, slow 4G-class throttling) meets **LCP ≤ 2.5 s** and **CLS ≤ 0.1**. Lab tools can't measure INP, so responsiveness is checked by manually testing the main interactions (tidy toggle, opening a case study, the tabs) on the profile with no visible delay, plus a lab blocking-time proxy (≤ 200 ms). · **After launch (real users):** target the 75th percentile at LCP ≤ 2.5 s, CLS ≤ 0.1, **INP ≤ 200 ms** once there's enough traffic to measure. This is a monitoring target, not a launch blocker. It must respect NFR-PRIV-01. | LAB, MAN |
| NFR-PERF-02 | Home's first-visit budget: **optimisation target, not a gate** (D-082) | **≤ 1 MB compressed transfer** on a first visit with an empty cache, measured at mobile (≈ 390 px) and desktop (1366 px) widths · **measured over the initial Home visit, with an empty cache and no scrolling or interaction. The window starts at navigation start and ends only after all three of these have happened: the page's load event, the completion of all four automatic section prefetches (D-142), and then 2 s with no network activity** · **counts** every request made in that window: the page, styles, scripts, web fonts, the hero photo, images and textures in the first screen, analytics and its requests, icons, the four automatic section prefetches, and any other page data prefetched automatically in that window · **doesn't count** images outside the first screen, whether loaded on scroll or fetched early by the browser, the résumé PDF (loads only on click), pages opened through links, or anything requested because of later navigation or interaction · **compressed transfer** means the transferred bytes Chrome reports for each request hop (`encodedDataLength`): the response headers as received, plus the encoded (compressed) response body. It excludes the bytes of the request sent, and TLS and transport overhead. It's measured as defined in [tech/evaluation.md](../tech/evaluation.md) §6 · measured and reported at each release; never blocks launch or a release | LAB |
| NFR-COMP-01 | Supported devices and browsers (D-038) | Latest 2 versions of Chrome, Safari (desktop and iPhone), Firefox, Edge · from 360 px to large desktop · touch and keyboard | MAN |
| NFR-PRIV-01 | Privacy-respecting measurement | Analytics count totals only, with no cookies and no personal data · no third-party requests that track visitors | INSP, AUTO |
| NFR-PRIV-02 | No phone number | Not on any page, not in the linked PDF | AUTO, CONT |
| NFR-PRIV-03 | Photo privacy (D-152) | The owner removes location and device data from every photo before publishing it to its external host (owner checklist) · public output contains no copies of content media; it only references them by HTTPS URL | CONT, AUTO |
| NFR-SEC-01 | Safe publishing | Served only over secure connections (HTTPS) · no secrets or private data in the published files | AUTO, INSP |
| NFR-CONT-01 | Real content only | No fictional or temp content at launch · site facts match the résumé PDF | CONT |
| NFR-CONT-02 | Confidential work framed safely | ION work uses relative metrics, a generic product description, redrawn diagrams, and focuses on reasoning | CONT |
| NFR-CONT-03 | Alt text | Every meaningful image has alt text written by the owner · decorative images are marked as decorative | AUTO, CONT |
| NFR-SEO-01 | Search-ready (launch gate) | Each canonical page (sections, project and trip pages) sets its own title, description and canonical address · anchored entries keep their containing page's canonical address · the sitemap lists canonical pages only (D-065) · intended public content is indexable and search-engine instructions allow it · the 404 view is not-for-indexing · **metadata is verified in a real browser with the app running**, because a pure single-page app sets it with JavaScript (D-061) | AUTO, INSP |
| NFR-SEO-02 | Link preview card | One designed preview card is used for every page (D-043) | AUTO, INSP |
| NFR-SEO-03 | Search outcome (monitored, **not a launch gate**) | After launch, check whether a search for the owner's name finds the site. Search engines control this, so it's tracked, not guaranteed. | INSP (post-launch) |
| NFR-MAINT-01 | Content-only additions (D-044) | Adding an entry of an existing type with an existing presentation pattern (project, trip, ticket, role, case study, build-log entry, timeline item) changes only content and media files · new types or patterns are out of this rule's reach · sample entries of every existing type publish and display with no code changes (D-094) | INSP, AUTO |
| NFR-MAINT-02 | Checks before publishing (D-055) | Publishing is blocked by any error listed in [content-model.md](content-model.md) section 7, checked across the whole published content · warnings are reported but don't block | AUTO |

> **Release gate (D-082):** NFR-PERF-01's launch gate (lab LCP and CLS, plus the responsiveness checks it defines) is the **blocking** launch and release gate. Its real-user INP target is monitored after launch and doesn't block. NFR-PERF-02 (1 MB) is an optimisation target: the automated check on each publish warns, and each release records the measured weight, but neither blocks.

## Left out on purpose
- Link-preview cards for individual pages: possible later
- Filtering the Timeline by track: not in scope
- "How I cut it": moved to Polish & media (D-045)
