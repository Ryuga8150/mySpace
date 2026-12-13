# Content model and authoring

> **Status:** Approved · **Planning step:** 4 · **Last updated:** 2026-12-13
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 4 was approved (D-047 to D-058).
> - 2026-12-12: Added "data files" to where drafts must never appear (§6, §7), after Step 5 (D-064).
> - 2026-12-12: §8 open item resolved by Step 8 (D-099, D-100).
> - 2026-12-12: Step 10 (D-139, D-141, D-142, D-145): file format and parsers chosen; originals referenced by Drive file ID in a private Google Drive (D-145 supersedes D-100); new media error for missing or publicly shared originals; "data files" wording updated for data carried inside page files.
> - 2026-12-13: M1 (D-152, superseding D-145, D-141 and D-056): photos are external HTTPS URLs; the media errors in §7 replaced by external-URL errors; §8 rewritten as External media; the how-to step in §9.3 updated; the Films note in §10 points to D-152.

This is the **content contract**: what mySpace's content is, how it's structured, how it moves from draft
to published, and how it's authored. v1 pages are built from it (D-044). A future dashboard must work with
this same model, not a different one (D-058).

This document is the **source of truth for content types**. It supersedes the content-type table in
[product-structure.md](product-structure.md). Entries are Markdown files with YAML front matter (D-139);
the tools are in [../tech/evaluation.md](../tech/evaluation.md).

## 1. Two kinds of content (D-047)
- **Entries** are dated, repeatable items with an ID and an address. One entry can appear in several views
  (D-001): for example, a project appears on the Workbench, on the Timeline and possibly as an exhibit.
  The v1 entry types are Role, Case study, Education, Project, Build-log entry, Trip, Ticket and Moment.
- **Blocks** are one-off page content: settings, section intros, the hero, the Now receipt and so on.
  They have no date and no address of their own, and **no draft state**: they're always part of the
  published site.

## 2. What the Timeline is built from (D-048)
The Timeline (FR-TL-01) is built from **published** entries. Nothing is written twice.

| Track | Entries |
|---|---|
| work | Roles (case studies open inside them) |
| school | Education |
| builds | Projects |
| travel | Trips, shown as compact one-liners |
| life (or any track) | Moments |

Build-log entries and tickets are not Timeline items.

## 3. Files, IDs and dates
### 3.1 File rule (D-049)
- An entry with its own page, photos or long text gets **its own file**: role, case study, education,
  project, trip.
- Tickets and moments get **one file per collection**.
- **Exception:** build-log entries always stay **inside their project's file**, even when they have photos.
  Their photos are attached to that specific build-log entry.
- Each entry's photos are referenced from the entry by a public **HTTPS URL** to the photo at its external
  host (D-152). mySpace holds no photo files of its own (§8).

### 3.2 IDs (D-050)
- Readable, set when the entry is created, and **never changed**, even if the title changes.
- **Unique across all content**, including nested build-log entries: `plura`, `thailand-2026`,
  `plura-log-2024-04-12`.
- A ticket's ID is `ticket-01`, shown as `#01`.
- Addresses, anchors and scrap placement (FR-GLB-08) are all built from the ID.

### 3.3 Dates (D-051)
- Every date records its precision: **year**, **month** or **day** (e.g. `2021`, `2024-03`, `2024-04-12`).
- A range has a start and an end, and the end can be **"now"**.
- How a date is displayed is always worked out from the stored value, so formatting is consistent.
- What the date means for each type is in the matrix and rules in section 4.

## 4. The contract

### 4.1 Address mapping (D-046, D-050)
| Type | Address | What opening it does |
|---|---|---|
| **Project** | Its own detail page (Workbench) | Opens the project page |
| **Trip** | Its own detail page (Beyond Work) | Opens the trip page |
| **Role** | Timeline page + stable anchor | Scrolls to the role |
| **Case study** | Timeline page + stable anchor | Scrolls to it and **expands it in place** (FR-TL-02) |
| **Education** | Timeline page + stable anchor | Scrolls to the education entry |
| **Moment** | Timeline page + stable anchor | Scrolls to the moment |
| **Build-log entry** | Its project's detail page + stable anchor | Scrolls to it and **expands it in place** if shown collapsed |
| **Ticket** | What's Next page + stable anchor | Scrolls to the ticket |
| *Blocks* | No address of their own | — |

Anchors are built from the entry's ID, so they never change. The exact address format is set in Step 5.

### 4.2 Shared structure (D-052)
**Single-value fields:** ID · title · summary (one line) · date or range · publish state · track · cover
photo · place

**Collection fields, present on every entry and allowed to be empty:**
- **Skills:** technologies and abilities (e.g. Angular, Spring), taken from the shared **skills list**.
  They feed the toolbox and the "skills in context" displays (FR-TL-05).
- **Tags:** short descriptive labels (e.g. *work trip*, *personal*, *hackathon*), taken from the shared
  **tags list**. They're shown as small labels only, never in the toolbox.
- **Links:** a label and an address each.
- **Related:** references to other entries.

**Single-value field matrix.** R = required, O = optional, — = not used (stays empty). The name in brackets is what that
shared field holds for the type.

| Field | Role | Case study | Education | Project | Build-log entry | Trip | Ticket | Moment |
|---|---|---|---|---|---|---|---|---|
| ID | R | R | R | R | R | R | R | R |
| Title | R (job title) | R | R (degree) | R | O | R | R | R |
| Summary | R (context line) | R (TL;DR) | O | R (pitch) | — | R | R (one-liner) | R (one-liner) |
| Date | R range | O range | R range | R start or range | R day | R range | O (opened) | R point |
| Publish state | R | R | R | R | R | R | R | R |
| Track | work (fixed) | — | school (fixed) | builds (fixed) | — | travel (fixed) | — | R (chosen) |
| Cover | — | O | — | O | — | R | — | — |
| Place | R (location) | — | O (location) | — | — | — (uses its places list) | — | O |

### 4.3 Type-specific fields and rules (*italic* = optional)
| Type | Fields | Rules |
|---|---|---|
| **Role** | Company, its case studies in order | At most one published role may end in "now" |
| **Case study** | The role it belongs to · **outcome** (one line, shown first: result-first) · problem · my part · constraints and trade-offs · **outcome detail** (the full section in the deep dive) · "what I'd do differently" · *redrawn diagram* · *"confidential" flag* | A diagram needs a text description · the "confidential" flag adds it to the NFR-CONT-02 checklist · **date:** when the work happened, if given. Without one it shows no date and follows the role's case-study order. |
| **Education** | Institution, *CGPA*, highlights (short items, *each with an optional link to an entry*) | Ordered within the Timeline by its date range |
| **Project** | Status (final cut, rough cut, test footage, drawer) · why I built it · lessons · *repo and demo links (as links)* · *photos* · *progress % (rough cut only)* · *cause of death (drawer only, when meaningful)* · "built while learning" flag + "added" note · "featured" flag · *build-log entries* | The "added" note is required when the learning flag is set · exactly one **published** project is featured · the project's skills are its stack |
| **Build-log entry** | What changed · what's next · *photos (attached to this entry)* | Nested in its project's file (D-049) · has its own ID and publish state · a published build-log entry needs a published project |
| **Trip** | Places (name and country, city level) · short story · field-note one-liners · photos | **The shared date range is the authoritative trip date** (there's no separate trip-date field) · work or personal kind is shown with tags · no film field in v1 |
| **Ticket** | Number · main or side quest · status (open, in progress, closed, never closes) · priority (high, medium, low) · *closed-by entry* · *closed date* | **Dates:** the shared date is the optional *opened* date. Closed-by and closed date are **required when status is closed**. Tickets are ordered by number. |
| **Moment** | *(none: shared fields only)* | A minimal entry: ID, title, summary, date, track, publish state, and collections that may be empty |

**Every photo:** URL (public HTTPS address of the image at its external host, D-152), alt text (required unless marked decorative), decorative flag, *caption*.

### 4.4 Blocks (no draft state, always published)
| Block | Fields |
|---|---|
| **Site settings** | Owner name, site title and description, résumé link (public, phone-free PDF), preview card image (photo URL with alt text), **home location (city or region only)**, reviewed number exceptions (the phone-check exceptions the owner has approved) |
| **Section pages** (one per tab, plus the 404) | Headline, intro (storyteller voice), search description (NFR-SEO-01) |
| **Hero** | Identity line, photo (URL) with alt text. The sub-line is derived (D-053). |
| **Now receipt** | Labelled lines (building, learning, next trip, playing or eating) |
| **Exhibits** | Three slots (A work, B project, C academic), each with an entry link, headline and key-result phrase |
| **Pad thai ledger** · **Badminton score sheet** | Rows |
| **Contact links** | Email, LinkedIn, GitHub, LeetCode |
| **Toolbox order** | Grouping and order of skills (the skills themselves are derived) |
| **Skills list** · **Tags list** | The shared names every skill or tag must come from |

## 5. Derived content (D-053)
Derived content is worked out from **published** entries only. It's never typed in a second time.

| Shown | Derived from |
|---|---|
| Toolbox receipt (FR-TL-05) | The skills on published entries. The *Toolbox order* block only sets grouping and order. |
| Torn map places (FR-BW-03) | The places on published trips, plus the home location in *Site settings* (**city or region only, never an address**) |
| Hero sub-line (FR-HOME-01) | Name from *Site settings*. Role, company and place from the published role whose range ends in "now". If there isn't one, role and company are left out. |
| Exhibits (FR-HOME-02) | Each slot links to a published entry and adds its own headline and key-result phrase (the phrase the red-pen circle marks, FR-HOME-03) |
| Timeline teaser (FR-HOME-04) | The most recent published Timeline entries |

## 6. Lifecycle (D-054)
| State | Where it appears |
|---|---|
| **Draft** | Only in local preview. **Never in public output**: not on pages, in lists, in derived content, in the **published data** (including data carried inside page files, D-142), in the sitemap or in search data. |
| **Published** | On the public site, once all checks pass |

- Every entry has a state, including each nested build-log entry.
- **Temp markers:** any value in any entry or block can be marked temp, meaning "placeholder, replace
  before launch". **A temp marker anywhere in published content, including any block, blocks publishing.**
  This makes NFR-CONT-01 automatic.
- Blocks are always published, so a temp marker in a block always blocks publishing.

## 7. Checks before publishing (D-055)
The checks run across the **whole published content**, not one file at a time.
**Errors (block publishing):**
- *Structure:*
  - a required field is missing for its type
  - a "not used" field has a value
  - a date is invalid or doesn't match the type's rules
  - a type rule is broken (closed ticket with no closed-by or closed date, learning project with no
    "added" note, progress on a project that isn't a rough cut, diagram with no text description)
- *Identity:* an ID appears twice anywhere, including nested build-log entries.
- *Internal references* (references to other entries: closed-by, exhibit, related, highlight, case
  study → role, build-log entry → project):
  - a reference doesn't resolve to an existing entry
  - **published content references a draft entry**
- *External links* (addresses outside the site): an address isn't valid URL syntax. Whether it's live is
  only a warning (see below).
- *Whole-site rules:*
  - there isn't exactly one featured **published** project
  - more than one published role ends in "now"
- *Shared lists:* a skill or tag isn't in its list.
- *Content safety:*
  - a temp marker anywhere in published entries **or any block**
  - something looks like a phone number in **published text or a link destination** (including phone
    links). A match the owner has reviewed and recorded as a legitimate exception (e.g. a score, a year
    range, a statistic) no longer blocks. Unreviewed matches block.
  - a non-decorative published image has no alt text
- *Media (D-152):* a published photo URL isn't valid URL syntax, uses a scheme other than **HTTPS**
  (including unsafe schemes), or is a known sharing-page link rather than a direct image address (for
  example a Google Drive file page, a Google Photos share link or a Dropbox page). Public output contains a
  copy of a content media file. Whether a photo's host is reachable is never checked during publishing.
- *Drafts:* any draft or temp content appears in public output (pages, lists, derived content, **published data**, sitemap).

**Warnings (publishing goes ahead):**
- an external link can't be reached right now (checking whether links are live never blocks publishing)
- a published role outside the 2–4 case-study guideline
- a published role that lists draft case studies (they stay hidden)
- a project with no cover
- a trip with no field notes
- a very long summary

## 8. External media (D-152)
Photos (and, in a later release, films) are **hosted outside mySpace** and referenced by public URL. This
replaces the earlier lifecycle of private originals and generated published versions (D-056, D-145 and
D-141, all superseded by D-152).

| | What it means |
|---|---|
| **Where media lives** | At an external host the owner chooses. No specific provider is part of the contract. |
| **What content stores** | The photo's public HTTPS URL, alt text (required unless decorative), the decorative flag and an optional caption |
| **What mySpace does** | Checks the reference (§7) and puts the URL in the page. The visitor's browser loads the photo from the host. |
| **What mySpace doesn't do** | Download, resize, re-encode, re-host or strip metadata from media. There's no image proxy or runtime optimiser (static export). |

- This applies to **every** photo: in entries, in nested build-log entries and in blocks (hero, preview
  card).
- Every photo has alt text (required unless marked decorative) and an optional caption (NFR-CONT-03).
- **Layout:** every photo slot has a fixed shape (D-080), so pages don't shift as photos load. No width or
  height fields are needed.
- **The owner's responsibility (NFR-PRIV-03):** before publishing a photo to its host, remove location and
  device data, and size and compress it sensibly. Use a direct image address, not a sharing page, and keep
  it available at a stable URL.
- **Trade-offs accepted with D-152:** host availability and URL stability become dependencies; photo size
  and compression affect page speed (LCP); the host sees each visitor's request; mySpace can't strip
  metadata from files it never processes.
- **Videos:** no video field in v1. When films arrive, they use public external video or provider embed
  URLs, with an explicit list of supported providers. Arbitrary HTML or iframe markup is never accepted.
- The repository stays **private** (D-099) for drafts, temp content and confidential early drafts. A public
  showcase would be a fresh, code-only repository.

## 9. Authoring (D-057)
Templates below are **field checklists**. The file format is Markdown with YAML front matter (D-139), and
they become copy-ready files in M1. **R** = required, *O* = optional. Every entry also has skills, tags, links and related,
which may be empty.

### 9.1 Entry templates
**Role** (own file)
- [ ] ID (R) · job title (R) · company (R) · context line (R) · location (R) · date range (R) · state (R)
- [ ] Case studies, in order (*O*: 0 or more; 2–4 is the guideline) · skills (*O*)

**Case study** (own file)
- [ ] ID (R) · title (R) · role it belongs to (R) · TL;DR (R) · outcome, one line (R) · state (R)
- [ ] Problem (R) · my part (R) · constraints and trade-offs (R) · outcome detail (R) · what I'd do
  differently (R)
- [ ] Date range of the work (*O*) · cover (*O*) · diagram + its text description (*O*, both together) ·
  confidential flag (*O*) · skills (*O*)

**Education** (own file)
- [ ] ID (R) · degree (R) · institution (R) · date range (R) · state (R)
- [ ] Highlights, each with an optional entry link (R)
- [ ] Summary (*O*) · location (*O*) · CGPA (*O*)

**Project** (own file)
- [ ] ID (R) · title (R) · pitch (R) · status (R) · start date or range (R) · state (R)
- [ ] Why I built it (R) · lessons (R) · skills, which are the stack (*O*, normally filled)
- [ ] Cover (*O*) · photos (*O*) · repo and demo links (*O*)
- [ ] Progress % (*O*, rough cut only) · cause of death (*O*, drawer only)
- [ ] Built-while-learning flag (*O*), with an "added" note (R when the flag is set) · featured flag (*O*,
  exactly one published project)

**Build-log entry** (inside its project's file)
- [ ] ID (R, unique across all content) · date, day precision (R) · what changed (R) · state (R)
- [ ] Title (*O*) · what's next (*O*) · photos attached to this entry (*O*)

**Trip** (own file)
- [ ] ID (R) · title (R) · summary (R) · date range (R, the authoritative trip date) · cover (R) · state (R)
- [ ] Places, city level (R) · short story (R) · photos (R)
- [ ] Field notes (*O*) · tags, e.g. *work trip* or *personal* (*O*)

**Ticket** (collection file)
- [ ] ID `ticket-NN` (R) · number (R) · title (R) · one-liner (R) · quest, main or side (R) · status (R) ·
  priority (R) · state (R)
- [ ] Opened date (*O*) · closed-by entry and closed date (R when the status is closed)

**Moment** (collection file)
- [ ] ID (R) · title (R) · one-liner (R) · date (R) · track (R) · state (R)

### 9.2 Block checklists
| Block | Check before publishing |
|---|---|
| Site settings | Name · site title and description · résumé link opens the **public, phone-free** PDF without sign-in · preview card image · home location at **city or region level** · reviewed number exceptions are current |
| Section pages | Every tab and the 404 has a headline, an intro in the storyteller voice and a search description |
| Hero | Identity line · photo with alt text · current role is published (for the sub-line) |
| Now receipt | Every line is real and current |
| Exhibits | Three slots, each linked to a **published** entry, with a headline and key-result phrase |
| Pad thai ledger · Badminton score sheet | Real rows only |
| Contact links | Email, LinkedIn, GitHub and LeetCode addresses are verified |
| Toolbox order | Groups only use names from the skills list |
| Skills list · Tags list | No duplicates or spelling variants |

### 9.3 How to add an entry
1. **Copy the template** for the type, or add an item to the collection file (tickets, moments) or to the
   project's build log.
2. **Pick the ID** (readable, unique, never changed later) and set the state to **draft**.
3. **Fill in the fields** from the checklist. Mark anything uncertain as **temp**.
4. **Add photo URLs**: the direct HTTPS address of each photo at its host (prepared as in §8), with alt
   text for each.
5. **Preview locally**: drafts and temp values are visible there.
6. When ready: clear the temp markers, set the state to **published**, run the **checks** and fix any
   errors.
7. **Publish.** How publishing works is set in Steps 8 and 10.

Adding an entry of an existing type changes only content files (D-044, NFR-MAINT-01).

## 10. Future-proofing (D-058, design only, nothing built)
- **Editor dashboard:** must work with **this content model**, not a different one. Draft and published,
  the checks, and the templates become its states, form rules and forms. Building it may still involve
  moving where content is stored or changing code, and that's acceptable.
- **Guestbook notes:** written by visitors, so they're stored **separately** from authored content. Reserved
  fields: name, note, optional link, date, moderation state.
- **Deferred types** (Food, Badminton, Notes/TILs, Lab rebuild) join as new entry types using the shared
  structure. The ledger and score-sheet blocks may become entry types then, which needs code changes as
  D-044 expects.
- **Films** join trips as a video media reference (Polish & media release), hosted externally (D-152).
  The video provider is still open (Q-4 in STATUS).
