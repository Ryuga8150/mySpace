# Scope and releases

> **Status:** Approved · **Planning step:** 2 · **Last updated:** 2026-12-13
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-11: Filled in after Step 2 was approved (D-023 to D-033).
> - 2026-12-12: Moved "How I cut it" (trip pages) out of v1 into Polish & media (D-045, Step 3).
> - 2026-12-13: M1 (D-152): the Polish & media prerequisite now points to D-152 (external video hosting) and Q-4 (which provider).

The long-term vision is in [product-structure.md](product-structure.md). This document says **which part
of that vision ships in each release**. A feature being in the vision doesn't mean it's in v1.

## Principle (D-023)
v1 is a **polished, coherent and genuinely useful portfolio**, not a partial version of the whole vision.
Scope is decided on product value, implementation complexity, dependencies, engineering risk and user
experience, never to meet a date (D-014).

## Core purpose (D-023)
A visitor should leave knowing:

| ID | What the visitor learns |
|---|---|
| **J1** | Who Paras is: an engineer with a distinctive personality |
| **J2** | That he can build: proof through projects, work and education |
| **J3** | How to reach him, including the résumé |
| **J4** | What he's like beyond work |

The minimum experience is J1–J3, delivered in the scrapbook identity. v1 also includes a small part of J4.

## v1: what ships

### Platform (D-024)
- **Fully static.** No logins, no database, no stored visitor input. Contact is through links.
- **No infrastructure for deferred features**: no sign-in, database, moderation or video infrastructure.

### Structure (D-025)
- **5 navigation tabs, one per section:** Home · Workbench · Timeline · Beyond Work · What's Next. There's
  no Guestbook tab. The navigation must look complete with 5 tabs.
- **Tidy/résumé view is a global presentation mode, not a section.** It works on every section and is
  always one click away.
- **Downloadable résumé PDF** (D-029), easily reachable from anywhere on the site. Exact placement is
  decided in Step 3.

### Sections (D-025, D-026, D-030)
| Section | v1 contents |
|---|---|
| **Home** | Hero with a real photo · Exhibits A–C · timeline teaser · Now receipt · contact tags |
| **Workbench** | Shelves by status (final cut, rough cut, test footage, the drawer) · featured build log · "built while learning" labels. Includes **genuine** shipped work, experiments, learning projects and unfinished work, each clearly labelled by status. **No fictional projects** (D-030). |
| **Timeline** | A **chronological edit list**: entries in time order, cutting-room styling, track labels as tags, case studies that open in place. Covers education and the toolbox receipt (D-026). |
| **Beyond Work** (small) | 1–2 trips, photo-first (Pisa, Thailand) · pad thai ledger · badminton score sheet · torn map of places visited as a **static illustration** |
| **What's Next** | A small section of main and side quest tickets with "closed by" links |

### Résumé PDF (D-029)
- The site links to the owner's Google Drive file. It must be **publicly accessible with no Google sign-in**.
- The owner keeps two versions. The site links **only the phone-free one** (D-010).

### Signature moments (D-027)
- The tidy/résumé toggle (core)
- A self-drawing red-pen circle on Exhibit A
- Scraps settling into place on scroll
- Hidden details: the footer timecode clock, a console note, a custom 404 page

All of these respect reduced motion.

### Theme (D-028)
- **Day theme only.** Colours are defined as **semantic tokens** that can carry a second theme.
- No v1 effort goes into designing, perfecting or testing the night theme.

### Content
- **Real content only.** Nothing fictional or temp ships ([content/inventory.md](../content/inventory.md)).
- Before launch the owner supplies: the hero photo, trip photos, real experiments and drawer projects, and
  the food, badminton and Now details.

## Three-way classification (D-031)

### A. Groundwork built in v1
Only things v1 itself needs, built so they don't block later releases.

| Groundwork | Why v1 needs it |
|---|---|
| Content as structured data separate from presentation, with fixed IDs, dates and track labels | Every v1 section reads it |
| Record and scrap layers, plus tidy mode | A v1 feature, and the basis for accessibility |
| Semantic colour tokens | v1 needs tokens for day anyway. Naming them by meaning lets a second theme be added without building that theme. |
| Mobile journal layout, accessibility structure, reduced motion | Required for v1 quality |
| A fixed web address for each section and entry | Case studies and trips can be shared |
| Scraps placed automatically from each entry's ID | The v1 layout needs it |

### B. Flexibility preserved
These are design choices that avoid blocking later releases. **No infrastructure is built for them in v1.**

| Capability later | What v1 does to keep it possible | Not built in v1 |
|---|---|---|
| Trip films | Media is referenced from entries (photos in v1). A film can be added later as another reference. | Video infrastructure |
| Guestbook tab | The navigation isn't hard-wired to five tabs | — |
| Editor dashboard | The content structure is clear enough for a future dashboard to read and write | Sign-in, database |
| Live Guestbook | It can be added later as a separate dynamic piece next to the static site | Storage, moderation |
| Cinematic timeline | Built from the same entries, dates and tracks | — |
| Night mode | Uses the semantic tokens | Night theme design and testing |
| Visitor passport | Can live only in the visitor's browser | — |
| Cut transitions | Not blocked by how pages are put together | — |
| Deferred content types | The content model can be extended | — |
| Résumé generated from site content, or hosted on the site | The PDF is a link, so it can be swapped | — |

### C. Not in v1
- Guestbook in any form
- Editor dashboard and sign-in
- Visitor passport and outtakes
- Cut transitions and shuttlecock arcs
- Cinematic and zoomable timeline
- Trip films, and the "How I cut it" part of trip pages (D-045)
- Night mode
- Future routes map
- Badminton mini game
- Food, Badminton, Notes/TILs and Lab rebuild content types

## Later releases (D-032)
These are themed candidate groups. **Their order and timing are set in Step 8 (roadmap)** and reviewed
after launch.

| Candidate group | Contents | Depends on |
|---|---|---|
| **Polish & media** | Night mode, trip films and "How I cut it" (D-045), cut transitions, shuttlecock arcs, passport and outtakes, future routes map | Semantic tokens; the video provider (hosting is external, D-152; which provider is Q-4 in STATUS); outtakes content |
| **Cinematic timeline** | Multi-track, scrubbable and zoomable timeline | Enough content to fill it; entry dates and tracks from v1 |
| **Interactive** | Editor dashboard + sign-in; live Guestbook + moderation, together or with the dashboard first | The content contract (Step 4); the dynamic boundary (Step 5) |
| **Later** | Badminton mini game, deferred content types, Lab rebuild | An extensible content model |

### Editor dashboard timing (D-033)
- The dashboard is **not in v1**. It belongs to the Interactive group.
- Content is updated monthly or less, so editing content files is acceptable until then.
- The 2-minute authoring goal (D-009) applies when the dashboard arrives.

## Checks for this scope
- Every **essential** v1 feature supports at least one core objective (J1–J4).
- Every **decorative** feature reinforces the approved visual identity and personality (D-006). It doesn't
  need to map to a functional objective.
- Every deferred item is in B or C and in exactly one later group.
- No v1 item depends on a later group. The v1 scope contains no sign-in, database, moderation or video
  infrastructure.

## Open (owner tasks, not blocking Step 3)
- Share the **public, phone-free** Google Drive résumé link.
- Supply the real content listed in [../STATUS.md](../STATUS.md), plus the email address to publish and
  the LeetCode username.
