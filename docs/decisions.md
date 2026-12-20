# Decision log

> **Status:** Live · **Last updated:** 2026-12-20
>
> **Change notes**
> - 2026-12-11: Created in Step 0. D-001–D-012 carried over from the design chat (`_handoff/`). D-013–D-022 come from the planning conversation.
> - 2026-12-11: Step 2 approved. Added D-023–D-034. D-022 marked Superseded by D-033.
> - 2026-12-12: Step 3 approved. Added D-035–D-046.
> - 2026-12-12: Step 4 approved. Added D-047–D-058.
> - 2026-12-12: Step 5 approved. Added D-059–D-069.
> - 2026-12-12: Step 6 approved. Added D-070–D-083. D-037, D-067 and D-068 marked Partly superseded by D-082; D-066 marked Partly superseded by D-083.
> - 2026-12-12: Added D-084 (owner answered Q-3).
> - 2026-12-12: Step 7 approved. Added D-085–D-098.
> - 2026-12-12: Step 8 approved. Added D-099–D-121. Version control started (D-101).
> - 2026-12-12: Step 9 approved. Added D-122–D-133. D-018, D-106 and D-118 marked partly superseded; D-116 marked clarified.
> - 2026-12-12: Step 10 approved. Added D-134–D-149. D-061 and D-100 marked Superseded; D-056, D-059, D-064 and D-099 marked partly superseded; D-068 marked resolved; D-039 marked deferred.
> - 2026-12-13: M1 planning approved. Added D-150–D-152 (owner-confirmed). D-141, D-145 and D-056 marked Superseded by D-152; D-055 and D-099 marked partly superseded by D-152; D-144 marked partly superseded by D-150; D-105 and D-113 marked clarified by D-151. D-059, D-069 and D-097 marked partly superseded by D-152 (media stage removed), with owner approval.
> - 2026-12-14: Added D-153 (owner-confirmed): the repository is public until private content is ready. D-150 marked partly superseded by D-153.
> - 2026-12-14: Added D-154 (owner-confirmed): staging and every Vercel step are deferred to M5. D-105 and D-143 marked partly superseded by D-154.
> - 2026-12-15: M2 plan (Revision 3) approved. Added D-155–D-157 (owner-confirmed). D-153 marked partly superseded by D-157.
> - 2026-12-20: M3 plan (Revision 3) approved. Added D-158–D-163 (owner-confirmed). D-111 marked partly superseded by D-158 (its sequence); D-090 marked partly superseded by D-159 (one presenter per type).

## How this log works
- Every decision gets the next number (D-023, D-024, …). Numbers are never reused.
- **Statuses:** **Proposed** (suggested, not agreed) · **Confirmed** (the owner agreed) · **Deferred**
  (postponed to a named step) · **Superseded** (replaced, see "Superseded by").
- Any conversation may add a **Proposed** entry. Only the owner makes an entry **Confirmed**.
- A Confirmed entry is never edited. To change it, add a new entry that names it under "Supersedes", then
  set the old entry's status to Superseded and fill in "Superseded by". That is the only edit allowed.
- "Why" and "Alternatives" are written down as they were discussed. If they weren't recorded, say so.
  Never invent them afterwards.

Template:
```
### D-000 · Title
- **Status:** Proposed · **Date:** YYYY-MM-DD · **Step:** n
- **Decision:**
- **Why:**
- **Alternatives considered:**
- **Supersedes / Superseded by:**
- **Details:** link to the spec section
```

---

## Carried over from the design chat (before planning)
"Why" and "Alternatives" for these entries were not recorded in the hand-off, except where noted.

### D-001 · Logbook structure
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** Almost everything is a dated *entry*, shown in many views (Home, Timeline, map, section pages).
- **Why:** Not recorded.
- **Details:** [product/product-structure.md](product/product-structure.md) › Core idea

### D-002 · Two-speed principle
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** Home answers the 30-second visitor (a recruiter). Every click deeper rewards the curious.
  The storyteller hero must never delay proof.
- **Why:** Recruiters skim. Personality should add to the proof, not get in its way.
- **Details:** [product/product-structure.md](product/product-structure.md) › Core idea, Home

### D-003 · Owner profile shapes the emphasis
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** Early career (0–2 years), so projects, learning speed and education carry weight. Fewer but
  deeper case studies. Confidential work is framed without exact numbers or names.
- **Details:** [product/product-structure.md](product/product-structure.md) › Core idea, Confidentiality patterns

### D-004 · Sections and names
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** Home · Workbench · Beyond Work · Timeline · What's Next · Guestbook.
- **Alternatives considered:** An earlier draft (Home · Workshop · Work · Life · Next · Log). The mapping is
  recorded in the details.
- **Details:** [product/product-structure.md](product/product-structure.md) › Sections

### D-005 · Storyteller voice
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** Reflective in headlines and intros, precise and result-first in proof, wry in the margins.
- **Details:** [product/product-structure.md](product/product-structure.md) › Voice

### D-006 · Visual identity "Field Notes & Footage"
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** Field journal base, cutting room for motion and the Timeline, desk for the Guestbook.
  Light mode = day journal, dark mode = night edit. Includes the type, colour, material semantics and
  mess gradient.
- **Details:** [design/visual-identity.md](design/visual-identity.md)

### D-007 · Record layer and scrap layer
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** Professional content (the record) is always readable, semantic and accessible. Decoration
  (the scraps) is hidden from screen readers and removed by Tidy up. Decoration never blocks reading.
- **Details:** [design/visual-identity.md](design/visual-identity.md) › Two layers, Rules

### D-008 · Tidy up / Résumé view
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** One toggle, always one click away, straightens everything into a clean, recruiter-friendly layout.
- **Details:** [product/product-structure.md](product/product-structure.md) › Global features

### D-009 · Guest and editor profiles, 2-minute entries
- **Status:** Confirmed (as a requirement) · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** Two profiles: Guest (public viewing) and Editor (the owner manages all content from a
  dashboard without editing code). Adding an entry should take about 2 minutes.
- **Note:** How and when it's delivered is deferred. See D-022.
- **Details:** [product/product-structure.md](product/product-structure.md) › Constraints carried forward

### D-010 · Personal data protection
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** Never publish the phone number from the résumé. Keep personal data out of external requests.

### D-011 · No implementation decisions yet
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** design chat
- **Decision:** No code, tech stack, database, auth or API design until the owner explicitly says so.

### D-012 · Prototype v1 locked as the reference design
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** 1
- **Decision:** Prototype v1 is locked as-is as the visual reference. Later changes go through this log.
- **Details:** [design/reference/prototype-v1.html](design/reference/prototype-v1.html)

---

## Planning conversation

### D-013 · Every conversation runs in Claude Code in this folder
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** 0
- **Decision:** `CLAUDE.md` plus `docs/` is how conversations share context. Docs don't need to work when
  pasted into other apps.

### D-014 · The launch timeline is an estimate, and how releases are prioritised
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** 0
- **Decision:** About one month is an aspiration, not a deadline. It never forces features to be cut.
  Release priority is set by product value, implementation complexity, dependencies, engineering risk and
  overall user experience. Aim for speed without giving up maintainability, architecture or quality.

### D-015 · How each planning step works
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** 0
- **Decision:** Every step goes: objective and why → topics → approaches and trade-offs with a
  recommendation → owner input and challenges → clarifying questions → agreed decisions, labelled
  Confirmed, Proposed, Open or Deferred → proposed deliverables → **explicit owner approval** before
  finalising or moving on. Docs follow decisions: a document is filled in only when its step is approved.
- **Why:** The owner wants to understand why each decision is made and stay involved in architecture
  decisions.
- **Alternatives considered:** Generating all planning docs in one pass (rejected).

### D-016 · Planning step order
- **Status:** Confirmed · **Date:** 2026-12-10 · **Step:** 0
- **Decision:** 0 docs architecture · 1 lock design · 2 scope and releases · 3 requirements · 4 content
  model and authoring · 5 application architecture · 6 design system · 7 module organisation ·
  8 process and roadmap · 9 multi-conversation collaboration · 10 technology evaluation. Real copy runs
  alongside as an owner task.
- **Supersedes:** The stage order in `_handoff/04` (lock design → editor dashboard → real copy → tech
  stack → implementation). The editor dashboard discussion is now part of Steps 2 and 4.

### D-017 · Documentation structure
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 0
- **Decision:**
  - A small `CLAUDE.md` that links to everything else. Only `docs/STATUS.md` is auto-imported. A "read
    before you…" table points to the right docs.
  - Folders by discipline: `product/`, `design/`, `architecture/`, `process/`, `content/`, `tech/`.
  - Stub files for future docs that hold only a header and "Not started".
  - Every doc header carries Status · Planning step · Last updated · Change notes.
- **Why:** Keeps the context that loads automatically small. Ownership lines up with disciplines. The full
  map is visible from day one. The change notes make up for having no version control (D-021).
- **Alternatives considered:** Putting everything in `CLAUDE.md`. Auto-importing more docs. One folder
  per conversation. Creating files only when their step starts.

### D-018 · Ownership and update rules
- **Status:** Confirmed, partly superseded by D-130 and D-132 · **Date:** 2026-12-11 · **Step:** 0
- **Decision:** The owner is the sole owner and manager of every doc. Conversations edit docs only for the
  current approved step, or when the owner asks. New decisions go in this log as Proposed; only the owner
  confirms them. Confirmed entries are superseded, never edited. `docs/STATUS.md` is updated at the end of
  every working session. There are no per-chat logs.
- **Alternatives considered:** Each doc area owned by one conversation (not chosen, because the owner
  manages everything). Per-chat session logs.

### D-019 · What wins when docs contradict each other
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 0
- **Decision:** Precedence, highest first: Confirmed decisions here (newest first) > approved spec docs >
  the prototype (for visual questions only) > code. A conversation that finds a contradiction stops,
  flags it and asks the owner. It never resolves the conflict on its own.

### D-020 · Moving `_handoff/` into `docs/`
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 0
- **Decision:** Hand-off content moves word for word, with only link paths changed. Already agreed items
  become D-001–D-012. Temp content stays marked and never ships. `_handoff/` is deleted only after the
  owner has checked the move.

### D-021 · Version control waits until Step 8
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 0
- **Decision:** No git repository until the Git workflow is designed in Step 8.
- **Consequence:** A doc that gets overwritten can't be restored. The change notes in each doc header and
  this log are the only history.
- **Alternatives considered:** Starting a local git repository in Step 0.

### D-022 · How and when the editor dashboard is delivered
- **Status:** Superseded by D-033 (originally Deferred → Step 2) · **Date:** 2026-12-10 · **Step:** 0
- **Decision:** To be decided in Step 2. The 2-minute authoring goal (D-009) stays fixed.
- **Why deferred:** It drives complexity more than anything else (sign-in, stored data, media upload,
  security), so its timing belongs with the scope trade-offs.

---

## Step 2: scope and releases
Approved by the owner on 2026-12-11. Full detail is in [product/scope-and-releases.md](product/scope-and-releases.md).

### D-023 · v1 principle and core purpose
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** v1 is a polished, coherent, genuinely useful portfolio, not a partial version of the whole
  vision. Core objectives: J1 who he is · J2 proof he can build · J3 how to reach him and the résumé ·
  J4 life beyond work. The minimum experience is J1–J3 in the scrapbook identity, plus a small part of J4.
- **Why:** The owner wants strong release decisions, not the full vision trimmed down.
- **Alternatives considered:** Treating the full product structure as the launch list (rejected).

### D-024 · v1 is fully static
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** No logins, no database, no stored visitor input. Contact is through links. No sign-in,
  database, moderation or video infrastructure is built for deferred features.
- **Why:** Most secure, fastest and cheapest option. Static still allows rich interaction in the browser.
  Deferring dynamic features costs no rework if content is kept as structured data.
- **Alternatives considered:** Static plus one small private form; dynamic parts in v1.

### D-025 · v1 sections, tabs and global modes
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** 5 tabs: Home · Workbench · Timeline · Beyond Work (small) · What's Next. No Guestbook tab.
  The tidy/résumé view is a global presentation mode, not a section. The résumé PDF is easily reachable
  from anywhere on the site.
- **Alternatives considered:** Professional core only (Home, Workbench, Timeline); every section in a
  light form; What's Next folded into Home or left out of v1.

### D-026 · The v1 Timeline is a chronological edit list
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** Entries in time order with cutting-room styling and track labels as tags. Case studies
  open in place. The cinematic multi-track timeline comes later, built from the same entries.
- **Why:** With about 10 real entries a multi-track view would look mostly empty. The scrubber is also
  the hardest part to make accessible.
- **Alternatives considered:** Cinematic-lite (tracks plus a year scrubber); the full cinematic timeline.

### D-027 · v1 signature moments
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** The tidy/résumé toggle (core) · a self-drawing red-pen circle on Exhibit A · scraps
  settling on scroll · hidden details (footer timecode clock, console note, custom 404). All respect
  reduced motion. Cut transitions, shuttlecock arcs and the passport are deferred.
- **Why:** A few polished moments are worth more than many rough ones.

### D-028 · Day theme only, built on semantic tokens
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** v1 ships the day theme. Colours are semantic tokens that can carry a second theme. No v1
  effort goes into designing, perfecting or testing the night theme.
- **Why:** Night mode would double the visual checking. The tokens keep adding it later cheap.
- **Alternatives considered:** Both modes in v1.

### D-029 · Résumé PDF from a public, phone-free Google Drive link
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** The site links to the owner's Google Drive PDF, which must be publicly accessible with no
  Google sign-in. The owner keeps two versions, and the site links only the version without the phone
  number (D-010 unchanged).
- **Alternatives considered:** A PDF hosted on the site; a PDF generated from site content. Both remain
  possible later.

### D-030 · Workbench shows genuine work of every status
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** Genuine shipped work, experiments, learning projects and unfinished work all appear,
  clearly labelled by status. No fictional projects.
- **Why:** Real unfinished work shows curiosity and learning.

### D-031 · Three-way classification of features
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** Every feature is one of three kinds:
  - **A, groundwork built in v1:** only what v1 itself needs, built so it doesn't block later releases
  - **B, flexibility preserved:** design choices only, with no infrastructure built
  - **C, not in v1**
- **Lists:** see scope-and-releases.md.

### D-032 · Later releases are themed groups
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** Polish & media · Cinematic timeline · Interactive (dashboard + sign-in, live Guestbook +
  moderation) · Later. Order and timing are set in Step 8 and reviewed after launch.
- **Alternatives considered:** A fixed release sequence now; an unordered backlog.

### D-033 · Editor dashboard timing
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** The dashboard isn't in v1. It belongs to the Interactive group. Content is updated monthly
  or less, so editing content files is acceptable until then. The 2-minute goal (D-009) applies when the
  dashboard arrives.
- **Supersedes:** D-022.
- **Alternatives considered:** The full dashboard at launch; using an existing editing product (still
  possible for the Interactive release, decided in Step 10).

### D-034 · Show the next step after each approved step
- **Status:** Confirmed · **Date:** 2026-12-11 · **Step:** 2
- **Decision:** After each planning step is approved, show the next step and briefly explain what it will
  cover before starting it. After Step 2, give a short overview of the whole remaining roadmap.
- **Why:** The owner wants to see the overall journey while keeping each discussion to one step.

---

## Step 3: requirements
Approved by the owner on 2026-12-12. Full detail is in [product/requirements.md](product/requirements.md).

### D-035 · How requirements are written
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** Each requirement has an ID, one "must" sentence, 1–3 acceptance checks, at least one
  verification method (AUTO, LAB, MAN, INSP, CONT), and a trace to J1–J4 or to identity for decorative
  features. No priority levels inside v1: anything less than a must belongs to a later release.
- **Alternatives considered:** Full user stories with Given/When/Then.

### D-036 · Accessibility: WCAG 2.2 AA
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** WCAG 2.2 AA for the record layer and every control.
  - **Acceptance:** automated checks plus manual keyboard and screen-reader testing, with no known AA
    violations at launch.
  - Material meanings also appear as text.
  - Essential text is never handwriting-only.
  - Any colour adjustment made for contrast is logged as a decision, because the prototype is locked
    (D-012).
- **Alternatives considered:** AA with decoration exempt; AAA where possible.

### D-037 · Performance targets
- **Status:** Confirmed, partly superseded by D-082 · **Date:** 2026-12-12 · **Step:** 3
- **Decision:**
  - **Targets:** LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms.
  - **Launch gate:** lab testing under a mid-range-phone, slow-4G profile. INP is checked by manual
    interaction testing plus a blocking-time proxy.
  - **After launch:** real-user measurement at the 75th percentile is a monitoring target, not a launch
    blocker.
  - **Weight:** Home's first visit is ≤ 1 MB compressed transfer, with what counts toward it defined in
    NFR-PERF-02.
- **Alternatives considered:** Speed targets with no weight budget; stricter targets.

### D-038 · Supported devices and browsers
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** The latest 2 versions of Chrome, Safari (desktop and iPhone), Firefox and Edge, at widths
  from 360 px to large desktop, with touch and keyboard. No old browsers.

### D-039 · Analytics: cookie-free totals only
- **Status:** Confirmed, deferred to a later release by D-147 · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** Page visits and résumé opens counted as totals, with no cookies, no personal data and no
  third-party tracking. The tool is chosen in Step 10.
- **Alternatives considered:** No analytics.

### D-040 · Timeline order and tracks
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** Newest first. All tracks appear, with travel and life entries as compact one-liners.
- **Alternatives considered:** Oldest first; career tracks only.

### D-041 · Tidy mode lasts for the browser tab
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** Once switched on, tidy mode stays on across pages in the same browser tab until that tab
  is closed. A new tab or a new visit starts in scrapbook mode.
- **Alternatives considered:** Remembered across visits; reset on every page.

### D-042 · Résumé link placement and behaviour
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** "Résumé (PDF)" in the header of every page and in the Home hero, prominent in tidy mode.
  It opens the Drive PDF in a new tab and is never embedded, so no Google code loads on the site.
- **Alternatives considered:** Footer plus hero; next to the tidy toggle; an embedded viewer.

### D-043 · One link-preview card
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** One designed preview card for every page. Every page still has its own title and
  description.
- **Alternatives considered:** A site card plus entry covers; a custom card for each page.

### D-044 · Content-only additions
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** Adding an entry of an existing content type, shown with an existing presentation pattern,
  changes only content and media files. A new content type or presentation pattern may need code changes,
  and that is expected.
- **Alternatives considered:** The same rule plus a 10-minute target.

### D-045 · "How I cut it" moves out of v1
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:** The "How I cut it" part of trip pages moves to the Polish & media group.
- **Why:** It describes how a film was edited, and films aren't in v1 (D-031).

### D-046 · Every entry has an address
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 3
- **Decision:**
  - Entries with a detail page (project, trip) get their own page address.
  - Entries shown inside a list (role, case study, education, build-log entry, ticket, compact timeline
    item) get the containing page's address plus an entry anchor. Opening that address scrolls to the
    entry and expands it if it's collapsible.
  - Expanding a case study updates the address bar without adding browser history steps.
  - The exact address format is set in Step 5.
- **Why:** Puts the Step 2 groundwork (a fixed address for each entry) into practice, and lets case
  studies be shared.

---

## Step 4: content model and authoring
Approved by the owner on 2026-12-12. Full detail is in [product/content-model.md](product/content-model.md).

### D-047 · Two kinds of content: entries and blocks
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** *Entries* are dated, repeatable, have an ID and an address, and can appear in several views. *Blocks* are one-off page content with no date and no own address. Blocks have no draft state: they're always part of the published site.
- **Why:** Follows the logbook principle (D-001): write once, show in many views.

### D-048 · The Timeline is built from published entries
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** Roles, education, projects, trips (compact) and the new minimal **Moment** type appear on the Timeline. Case studies sit inside roles. Build-log entries and tickets aren't Timeline items.
- **Why:** No duplicate content. The Moment type gives the life track something to show.
- **Alternatives considered:** Existing entries only (life track empty); separate Timeline items (duplicates).

### D-049 · File rule, with a build-log exception
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** An entry with its own page, photos or long text gets its own file (role, case study, education, project, trip). Tickets and moments get one file per collection. **Exception:** build-log entries always stay inside their project's file, even with photos, which are attached to that build-log entry.
- **Alternatives considered:** One file per entry everywhere; one file per type.

### D-050 · Readable IDs, fixed and unique across all content
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** IDs are readable, set at creation, never changed, and unique across all content, including nested build-log entries. A ticket's ID is `ticket-01`, shown as `#01`. Addresses and anchors are built from IDs, following the address mapping in content-model.md (projects and trips get pages; other entries use their containing page plus an anchor; case studies and build-log entries expand in place).
- **Why:** Readable, shareable addresses that never break, and stable scrap placement.
- **Alternatives considered:** Numbered IDs.

### D-051 · Dates with precision
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** Each date records its precision (year, month or day). Ranges can end in "now". Display is always derived from the stored value. Meanings for each type are in content-model.md (e.g. a ticket's date is when it was opened, a case study's date is optional, and the trip date range is authoritative).

### D-052 · One shared structure for every entry
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** Every entry has the same shared fields. Required, optional and not-used single-value fields are set per type in the matrix in content-model.md. The collection fields (skills, tags, links, related) exist on every entry and may be empty. Skills are technologies and abilities that feed the toolbox. Tags are descriptive labels that only display. Nothing meaningless is forced into a type.

### D-053 · Derived content
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** Worked out from published entries only. The toolbox comes from entry skills. Map places come from trips plus a city- or region-level home location. The hero's role, company and place come from the current published role, and are left out if there isn't one. Each exhibit links to a published entry and has its own headline and key-result phrase.
- **Why:** Derived content can't drift out of date.
- **Alternatives considered:** Hand-written toolbox, map list and hero line; standalone exhibit text.

### D-054 · Draft and published, plus temp markers
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** Every entry, including each nested build-log entry, is draft or published. Drafts never appear in public output (pages, lists, derived content, sitemap, search data), only in local preview. Any value can be marked temp. A temp marker anywhere in published content, including blocks, blocks publishing.
- **Why:** Makes NFR-CONT-01 (no temp content) automatic.
- **Alternatives considered:** Draft/published only; published only.

### D-055 · Checks before publishing
- **Status:** Confirmed, partly superseded by D-152 · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** The checks run across the whole published content. Errors block publishing: structure, IDs, internal references (they must resolve, and published content can't reference drafts), external link syntax, whole-site rules, shared lists, temp markers, phone-number patterns in published text and link destinations (owner-reviewed exceptions allowed), alt text, media exposure, drafts in output. Warnings don't block: external links that can't be reached, guideline issues. The full list is in content-model.md.
- **Alternatives considered:** Warnings only; a manual checklist.

### D-056 · Media lifecycle
- **Status:** Superseded by D-152 (was Confirmed, partly superseded by D-145) · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** Originals are private source files stored with their entry or block. They're never changed and never exposed in public output. Published versions are generated with location and device data removed, sized and optimised. This applies to photos in entries, nested build-log entries and blocks.
- **Why:** Phone photos can reveal home locations. The weight budget needs sized photos.
- **Alternatives considered:** Publishing photos with their original data.

### D-057 · Templates and block checklists
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** A template for each entry type, an authoring checklist for each block, and a short "how to add an entry" guide. They stay field checklists until the file format is chosen in Step 10.
- **Why:** Makes the content-only rule (D-044) easy to follow.
- **Alternatives considered:** Field reference only.

### D-058 · Future-proofing
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 4
- **Decision:** The dashboard must work with this content model, not a different one. Building it may still involve moving where content is stored or changing code. Guestbook notes are stored separately from authored content. Deferred types join as new entry types. Films join trips as a video reference. Nothing is built for these in v1.

---

## Step 5: application architecture
Approved by the owner on 2026-12-12. Full detail is in [architecture/overview.md](architecture/overview.md).

### D-059 · Parts, responsibilities and two kinds of output
- **Status:** Confirmed, partly superseded by D-142 and D-152 · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** Content store (private) → publish pipeline (check → resolve → media → build → verify) → output → the app (presentation plus behaviour). **Public output** contains only resolved published data: the app, published data files, published photos, the no-script fallback and the sitemap, as static files only (D-024). **Local preview output** comes from the same resolution logic, may contain drafts and temp values, and is never deployed or included in public output. The presentation receives resolved data only.

### D-060 · Content work happens once, at publish
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** The pipeline produces published data files with derived content already worked out (Timeline, toolbox, map places, hero line, teaser). The app displays them and adds behaviour. It never assembles content from raw files.
- **Why:** Faster pages, no layout jumps, and everything is checked before going live.
- **Alternatives considered:** Assembling some content in the browser.

### D-061 · Page model: pure single-page app
- **Status:** Superseded by D-136 (was Confirmed) · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** Chosen by the owner for smooth tab switching and keeping state across tabs. It replaces the round-1 "works without scripts" choice, which was never recorded. **Trade-offs, documented and accepted:** <br>• search engines need to run JavaScript to see page-specific metadata and content <br>• social previews show the site-level card (D-043) <br>• the 404 view may be served with HTTP 200, a soft-404 risk, so FR-GLB-09 is relaxed and the view is marked not-for-indexing <br>• the no-script fallback covers contact and résumé access only <br>• the NFR-PERF-01 targets are unchanged, with the risk accepted <br>Intended public content stays indexable, and metadata is verified in a real browser.
- **Why:** The owner preferred an app-like experience after the trade-offs were explained.
- **Alternatives considered:** Separate pages; a pre-rendered single-page app (recommended, which keeps every approved requirement).

### D-062 · In-app navigation rules
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** Every address opens directly and on refresh. <br>• **Page navigation:** updates title, description and canonical address, moves focus and announces the page, adds one history step, counts a page view. <br>• **Anchored-entry state** (case study, build-log entry): updates only the fragment, keeps the page's canonical address, adds no history step. <br>• **Direct fragment navigation:** opens the containing page and reveals, expands and focuses the entry. <br>• **Back and forward:** restore the page with the same entry open and the same scroll position. <br>• **Unknown addresses:** show the 404 view, marked not-for-indexing.

### D-063 · No-script fallback
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** Without scripts, visitors see the owner's name, one line, contact links and the résumé link. It guarantees J3, not the full portfolio.
- **Alternatives considered:** A blank page.

### D-064 · Public and preview output kept apart
- **Status:** Confirmed, partly superseded by D-142 · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** Public data files are built only from published content. Excluding drafts is a pipeline job, because anything in a data file can be downloaded. Preview output includes drafts and temp values, shows a "PREVIEW" banner, is kept separate, and is never deployed. The verify stage checks public output contains no draft or temp content.

### D-065 · Address format, canonical pages and sitemap
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** Sections: `/`, `/workbench`, `/timeline`, `/beyond-work`, `/whats-next`. Detail pages by type: `/projects/<id>`, `/trips/<id>`. Anchored entries: `<containing page>#<id>`. Lowercase with hyphens, never changed. Only section pages and project and trip pages are canonical and listed in the sitemap. Fragment addresses are shareable, but their canonical address is the containing page.
- **Why:** Links survive renaming a tab.
- **Alternatives considered:** Addresses by section (`/workbench/plura`).

### D-066 · Record and scrap layers in practice
- **Status:** Confirmed, partly superseded by D-083 · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** Scrap rotation and offset are a fixed calculation from the entry's ID: nothing is stored, and nothing jumps. Tidy mode is one app-wide setting kept in the browser tab's state. Screen readers don't see scraps.

### D-067 · Weight budget: advisory warning vs release gate
- **Status:** Confirmed, partly superseded by D-082 · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** Every publish warns, without blocking, if Home's first visit is over budget. Before each release (v1 and later), the LAB check of NFR-PERF-02 (≤ 1 MB, target unchanged) and NFR-PERF-01 blocks the release if it fails, until it's fixed or a superseding decision is recorded.
- **Why:** v1 requirements are musts (D-035), but everyday publishing shouldn't be blocked during development.
- **Alternatives considered:** Blocking every publish.

### D-068 · Data-loading strategy deferred to Step 10
- **Status:** Confirmed, partly superseded by D-082, resolved by D-142 · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** How section data loads (on demand, preloading, all at once) is decided with the technology. NFR-PERF-02 is unchanged.

### D-069 · Later features connect to a static core
- **Status:** Confirmed, partly superseded by D-152 · **Date:** 2026-12-12 · **Step:** 5
- **Decision:** The public site never depends on a live service. <br>• **Dashboard:** writes the content store, then runs the same pipeline and checks; sign-in exists only for the dashboard. <br>• **Guestbook:** a separate service behind one isolated app module, with notes stored apart from authored content; its failure doesn't affect the site. <br>• **Analytics:** one isolated, removable module. <br>• **Films:** added to the media stage. <br>Nothing is built in v1.

---

## Step 6: design system architecture
Approved by the owner on 2026-12-12. Full detail is in [design/design-system.md](design/design-system.md).

### D-070 · Two token layers
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Raw values (the palette) and roles (what a colour is for, e.g. `paper`, `ink`, `red-pen`, `status-shipped`, `focus`). Components use roles only. v1 ships the day theme; night mode later remaps roles (D-028).
- **Why:** Theming becomes a remapping, not a redesign, without the overhead of component-level tokens.
- **Alternatives considered:** Three layers (adds component tokens); roles only.

### D-071 · Colour adjustments and new roles
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Adjustments to the locked prototype, made under D-036: <br>• status green `#2E7D4F` → `#2B7549` <br>• secondary labels (`#7A756A`, `#8A8478`) use `ink-muted` `#6B655A` <br>• new `control-border` `#8C8371` for interactive boundaries <br>• new `focus` (`#3E5C8A`, light surfaces) and `focus-on-dark` (`#F4EFE4`, dark surfaces), each a 2 px offset outline at ≥ 3:1 against its surface <br>• highlighted text is always ink <br>• edge and grid are decoration-only
- **Why:** Each original value failed WCAG AA in the prototype check. These are the smallest changes that pass.
- **Alternatives considered:** Using green only for large text and icons.

### D-072 · Type system and font hosting
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Four roles: handwriting (Caveat 400/500), editorial (Instrument Serif 400), body (system sans), labels (system mono). Fonts are hosted with the site, trimmed to Latin, with only these weights. Minimums: body 16 px, labels 12 px (raised from 11 px), meaningful handwriting ≥ 20 px.
- **Why:** An external font service is a third-party request (NFR-PRIV-01). 11 px uppercase mono is hard to read on phones.
- **Alternatives considered:** Keeping 11 px labels.

### D-073 · Spacing scale
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** One 4 px-based scale: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96.

### D-074 · Two layouts, one width breakpoint
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** 768 px is a viewport-width breakpoint, not a device distinction. Below it is the mobile journal; from it up is the desktop layout, scaling smoothly to a maximum content width.
- **Why:** Fewer layouts to design and test, with no device guessing.
- **Alternatives considered:** A third, tablet layout.

### D-075 · Mess level per section
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** A mess level controls scrap count, rotation range and overlap. Home 1 · Workbench 1 · Timeline 2 · What's Next 2 · Beyond Work 3. Mobile drops one level but never below 1. Tidy mode is level 0 everywhere.
- **Why:** Consistent, and tidy mode falls out of the same setting.
- **Alternatives considered:** Separate rules per section.

### D-076 · Building blocks and the red-pen distinction
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Record components (accessible, kept in tidy mode) and scrap pieces (hidden from screen readers, removed in tidy mode), as listed in design-system.md §7. Every scrap is attached to one record component. Red-pen **marks** are decoration; red-pen **asides** are content (accessible, AA, ≥ 20 px, kept in tidy mode). Every record component remains understandable with all scraps removed.
- **Alternatives considered:** Treating asides as decoration.

### D-077 · Text equivalents for materials
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Tape → "Rough cut" label · staple → "Final cut" label · postmark → place and date as text · highlighter → result emphasised in text · sticky note → the ticket's text · circled frame → "Favourite" label · red-pen marks → decoration only.

### D-078 · Tidy mode across the system
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Level 0 · all scraps hidden, including textures · no rotation or overlap · handwriting switches to the body font with every word kept · record content and controls unchanged.
- **Alternatives considered:** Keeping handwriting in tidy mode.

### D-079 · Motion system
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Tokens: `fast` 150 ms, `base` 250 ms, `slow` 700 ms, `draw` 900 ms, one soft ease-out with no bounce, a small stagger. Decoration animates; record content is never hidden or delayed. Scraps animate only position, rotation and opacity. **Navigation-transition exception:** a 150 ms fade of page content on page navigation, off under reduced motion. Entry expansion takes 250 ms and is visitor-initiated. Settling and the circle play once per section per browser tab, including across refresh. Under reduced motion, nothing animates.
- **Why:** Calm and not repetitive in an app that keeps state.
- **Alternatives considered:** Replaying on every view; an instant tab swap; a springy overshoot.

### D-080 · Textures and photo slots
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Grid and paper drawn in code, scraps as small vector graphics, one small repeating grain image. No separate ceiling for decorative assets: they're optimised during implementation (D-082). Every photo slot has a fixed shape. Real materials may replace stock pieces later.
- **Alternatives considered:** Image textures throughout; flat colour only.

### D-081 · Preview sheet
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** A rendered design reference at `docs/design/reference/design-system-preview.html`. Design reference only, not implementation.

### D-082 · The 1 MB budget becomes an optimisation target
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Partly supersedes D-037 (the weight bullet), D-067 (the release-gate part for NFR-PERF-02) and D-068 (its "NFR-PERF-02 unchanged" clause). NFR-PERF-02 (≤ 1 MB compressed transfer for Home's first visit, same counting rules) is measured and reported, and never blocks launch or a release. The per-publish warning stays, and each release records the measured weight. LCP ≤ 2.5 s, CLS ≤ 0.1 and INP ≤ 200 ms are unchanged and remain the blocking gate (NFR-PERF-01).
- **Why:** The owner wants to establish the intended visual experience first and optimise during implementation. Speed is still guaranteed by the Core Web Vitals gate.
- **Alternatives considered:** Keeping 1 MB as a release gate (D-067).

### D-083 · Scrap placement inputs
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Refines D-066 ("same everywhere" becomes "same in the same context"). The entry ID is the fixed seed. The presentation context (section and component slot) may influence placement. The mess level for that section and layout sets scrap count, rotation and overlap. The same entry in the same context at the same mess level always produces the same placement. Nothing is stored or random.

### D-084 · Inactive tabs: fade the background, not the label
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 6
- **Decision:** Inactive section tabs show their tab colour faded to 60% over paper, with the label in full `ink`. This replaces the prototype's treatment, which faded the whole tab, label included, to 60% opacity. An adjustment under D-036.
- **Why:** The prototype's labels were 2.7–3.2:1, failing WCAG AA. The fix gives 9.3–10.8:1 and looks almost the same.
- **Alternatives considered:** Keeping the prototype's 60% opacity on the whole tab.

---

## Step 7: component and module organisation
Approved by the owner on 2026-12-12. Full detail is in [architecture/modules.md](architecture/modules.md).

### D-085 · Five top-level parts, one-way dependencies
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Five top-level parts; dependencies point one way.** <br>• **Content:** data only <br>• **Contract:** the single definition of entry types, blocks, fields, checks (D-055) and the published data shape <br>• **Pipeline:** depends on Contract <br>• **Design system:** depends on tokens only <br>• **App:** depends on Contract and Design system <br>Nothing depends on the App. Physical layout (repositories, and where originals are kept) is decided in Step 8, with Q-2.

### D-086 · Hybrid organisation
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Hybrid organisation.** The design system is organised by layer (tokens, record components, scrap pieces, motion styles, placement). The app is organised by feature: one area per section, plus one presenter per entry type.
- **Alternatives considered:** By feature only; by layer only.

### D-087 · Content-agnostic design system
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **The design system is content-agnostic.** Components take plain values. The scrap placement calculation (D-083) lives here and takes a seed string, a context and a mess level.
- **Alternatives considered:** Entry-aware components.

### D-088 · One shared contract
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **One shared contract** for checks, pipeline and app.
- **Alternatives considered:** Separate definitions in the pipeline and the app.

### D-089 · App modules and single ownership
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **App modules, each with one owner for its state and behaviour:** <br>• **Frame:** tabs, the tidy toggle *control*, résumé link, footer and clock, the 404 view, the console note <br>• **Navigation:** browser history, the address and fragment, **which anchored entry is open**, page metadata and canonical, focus moves and page announcements, **saving and restoring scroll position for each history step**, and sending the announcements <br>• **App state:** tidy-mode state, and the record of which animations have played in this tab. Nothing else. It exposes a public interface (*should this animation play?* · *mark it as played* · *tidy on or off*) and performs every update itself. <br>• **Data access:** the only loader of published data files, which isolates D-068 <br>• **Behaviours:** decide **when** animations trigger: settling, the red-pen circle, the page fade, the entry-expansion motion. They react to Navigation's page and entry changes, and use **App state's public interface** to ask whether an animation should play and to ask for it to be marked as played. Behaviours never touch the record directly; App state makes every update. <br>• **Sections:** Home, Workbench, Timeline, Beyond Work, What's Next, plus the project and trip pages. Each decides what appears where, in which context, and at which mess level. <br>• **Presenters:** entry, block and derived-view presenters (D-090) <br>• **Analytics:** optional, listens only (D-092) <br>**The design system owns animation styles and timings.** No module manages another module's state. The no-script fallback and sitemap are pipeline outputs (D-059).

### D-090 · Registry, presenters and sections
- **Status:** Confirmed, partly superseded by D-159 (one presenter per entry type and representation; the registry maps context and type) · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Registry and presenters: responsibilities.** <br>• The **registry** only maps an entry type to its entry presenter. It owns no rendering and no business logic. <br>• **Presenters** turn contract data into values for design-system components. They hold no state and load nothing. <br>• **Sections** decide where an entry appears, in which context (variant) and at which mess level. <br>• **Entries go through the registry**, because the Timeline and teaser mix types. **Blocks and derived views appear in fixed places**, so sections use their presenters directly (table below). <br>• There's no generic "block renderer": it's replaced by block presenters.
- **Alternatives considered:** Each section handling its own types; a separate presenter per type per context.

### D-091 · Sharing rule: promote on second use
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Sharing rule.** Sections never depend on each other. Code moves to a shared home on its second use.
- **Alternatives considered:** Shared from the start.

### D-092 · Announcements interface for analytics
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Analytics uses a small, explicitly defined announcements interface.** <br>• v1 has exactly two named announcements, each with defined data: **page viewed** (canonical address): every page navigation, **including opening a project or trip page** · **entry opened** (entry ID, containing page): **only an in-place expansion**, such as opening a case study or build-log entry. Going to a project or trip page sends *page viewed* only, never an extra *entry opened*. <br>• **Navigation** sends them, and analytics listens. The core doesn't depend on how analytics works, and removing analytics breaks nothing. <br>• **This is not a generic event bus or plugin framework.** Adding an announcement is a deliberate change to the interface. <br>• **The future Guestbook is a different concern:** it will have its own service boundary and data access, planned with its release (D-069). Announcements aren't how it integrates. <br>• Nothing is built for the Guestbook or for any plugin framework in v1.
- **Alternatives considered:** Direct calls from navigation to analytics; a generic event bus.

### D-093 · Naming and public faces
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Naming.** Lowercase with hyphens, using the docs' vocabulary (`case-study`, `build-log-entry`, `beyond-work`, `whats-next`). One word means one thing everywhere. Each module has one public face.

### D-094 · Automated guardrails
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Automated guardrails** (tools chosen in Step 10): a dependency check, and a content-only check that publishes sample entries of every existing type and shows them with no code changes. Both fail the build.
- **Alternatives considered:** Convention and review only.

### D-095 · Module cards
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Module cards:** each module has a short card next to it (purpose, what it exposes, what it may depend on, announcements sent or heard). `modules.md` holds the overall map and the ownership tables.
- **Alternatives considered:** modules.md only.

### D-096 · Adding a new entry type or presentation pattern
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Steps for adding a new entry type or presentation pattern:** <br>1. contract <br>2. checks <br>3. presenter with its variants <br>4. a registry row <br>5. a section placement, if it appears somewhere new <br>6. new design-system components if needed, shown in the preview sheet <br>7. a sample entry in the content-only check

### D-097 · Later-feature slots named, not built
- **Status:** Confirmed, partly superseded by D-152 · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Later-feature slots are named, not built** (D-031, D-069): <br>• **Dashboard:** a separate part that writes the content store and runs the same pipeline and checks <br>• **Guestbook:** its own service and data access, plus an app module, planned with its release <br>• **Films:** the pipeline's media stage, plus a video component
- **Alternatives considered:** Empty placeholder modules.

### D-098 · Timeline teaser: up to three entries
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 7
- **Decision:** **Timeline teaser:** "Home shows up to three of the most recent published Timeline entries, following the Timeline's ordering and track rules." There are no separate quotas per track and no ranking logic. Confirmed by the owner (FR-HOME-04 had left the number to Step 6).

---

## Step 8: process, Git workflow, Definition of Done, roadmap
Approved by the owner on 2026-12-12. Full detail is in [process/workflow.md](process/workflow.md) and [process/roadmap.md](process/roadmap.md).

### D-099 · One private repository
- **Status:** Confirmed, partly superseded by D-152 · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **One private repository** for code, content, originals and docs. Settles Q-2. A public showcase later is a fresh, code-only repository, never this one made public.
- **Why:** A public repository would expose originals with location data, drafts, temp content and early confidential ION drafts, and would conflict with D-056 and D-059. The owner first chose public, then switched.
- **Alternatives considered:** One public repository; two repositories (public code, private content).

### D-100 · Originals in the repository with large-file handling
- **Status:** Superseded by D-145 (was Confirmed) · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Originals in the repository using large-file handling**, with the tool chosen in Step 10. Resolves the content-model §8 open item.
- **Alternatives considered:** Originals outside the repository.

### D-101 · Version control starts; bootstrap commit
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Version control starts on Step 8 approval** (ending D-021's wait). <br>• **Bootstrap exception:** the first commit goes directly on `main`, and `develop` is created from it. <br>• After that, every change follows D-103. <br>• Doc headers keep short dated change notes.

### D-102 · Retiring _handoff/
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **`_handoff/`** is included in the first commit. It's removed later on a `chore/retire_handoff` branch, using only `rm -rf _handoff`, merged with owner approval. Q-1 stays open until the owner's OK.

### D-103 · Branch model: two permanent branches, two workflows
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Branch model:** two permanent branches (`main`, `develop`), **two workflows** (PCR and direct), and the merge-target rules in workflow.md §3.5. **Every change goes through a branch and review**, including the owner's own content changes.
- **Why:** The owner's chosen workflow: a stable integration line, room for multi-task work, and review of every change.
- **Alternatives considered:** Short branches straight off main; committing straight to main.

### D-104 · Publishing and releasing
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Publishing and releasing.** <br>• **Publish** = any approved change going live: a merge into `main`, once the automated checks pass. <br>• **Release** = a declared roadmap milestone going live (v1, a later group). It must also pass the release gate (D-109). <br>• Promoting `develop` to `main` needs automated checks plus owner approval, and the full gate **only** for a declared release. <br>• **Before launch, `main` isn't served publicly.** `develop` is merged into `main` at milestone ends as approved baselines, and the first public publish is the v1 release.

### D-105 · Staging from develop
- **Status:** Confirmed, clarified by D-151, partly superseded by D-154 (no staging before M5) · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Staging:** `develop` builds a non-public staging site from published content only (never drafts, D-064). It's not indexed or linked. Hosting is chosen in Step 10.

### D-106 · Commits and docs, with the shared-doc rule
- **Status:** Confirmed, partly superseded by D-130 and D-132 · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Commits and docs.** <br>• Commit message: a short imperative summary plus the reason, citing D- or FR/NFR IDs. <br>• Changes update their docs in the same change. <br>• **Shared docs** (`decisions.md`, `STATUS.md`, `requirements.md`, `CLAUDE.md`) are edited **only by the orchestrator on the PCR branch**, or on the direct branch itself. Task agents propose those edits in their hand-off instead.
- **Alternatives considered:** Header change notes dropped in favour of Git history.

### D-107 · Approval boundaries
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Approval boundaries.** The owner must explicitly approve: <br>• task → PCR merges <br>• PCR → `develop` merges <br>• direct branch → `develop` merges <br>• `develop` → `main` merges <br>• every hotfix merge, both into `main` and back into `develop` <br>• sync merges <br>• publishing and releasing <br>• deleting any branch, or rewriting history <br>• removing a worktree that has uncommitted changes <br>• creating a remote, pushing, or changing repository settings or visibility <br>The orchestrator may prepare changes, run checks, review diffs and **recommend** merges. It never merges without explicit authorisation.

### D-108 · Definition of Done
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Definition of Done:** a core list plus extras by type of change, **plus a list for each level** (task, PCR, direct, promotion) (workflow.md §10)

### D-109 · Release gate
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Release gate** (workflow.md §11), with releases declared explicitly by the owner

### D-110 · v1 milestones M0–M5
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **v1 milestones M0–M5** (roadmap.md §1), delivered as PCRs or direct changes. Each milestone ends with a `develop` → `main` baseline merge and a roadmap review.

### D-111 · Section build order in M3
- **Status:** Confirmed, partly superseded by D-158 (the one-at-a-time sequence; risk first is kept) · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Section build order in M3:** <br>1. Workbench and project pages <br>2. Timeline <br>3. Home <br>4. Beyond Work <br>5. What's Next
- **Alternatives considered:** Home first.

### D-112 · Later release order
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Later release order:** <br>1. Polish & media <br>2. Interactive <br>3. Cinematic timeline <br>4. Later <br>Reviewed after launch.
- **Alternatives considered:** Interactive first.

### D-113 · Launch needs real content in every section
- **Status:** Confirmed, clarified by D-151 · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Launch needs real content in every section**
- **Alternatives considered:** Launching with empty sections hidden.

### D-114 · When to use a PCR
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **When to use a PCR.** Use a PCR when a change needs **several tasks**, **parallel development**, **meaningful task dependencies**, or **its own integration boundary**. Otherwise use a direct `feature/` or `fix/` branch. The orchestrator proposes which, and the owner decides.

### D-115 · Branch naming
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Branch naming.** <br>• `PCR-name_of_change` <br>• `feature/name_of_feature` <br>• `fix/name_of_issue` <br>• `hotfix/name_of_issue` <br>• `docs/name` and `chore/name` <br>Words are lowercase, joined with underscores, and the prefix is exact. New categories need owner approval. A task branch's parent PCR is recorded in the PCR record and the branch description.

### D-116 · Worktrees for parallel subagents
- **Status:** Confirmed, clarified by D-131 · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Worktrees for parallel subagents** (lifecycle in workflow.md §12). One task, one branch, **one worktree, one agent**. No two agents ever share a working directory. **Removing a worktree never deletes its branch.**

### D-117 · Branch retention
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Branch retention.** **No branch is ever deleted automatically**: PCR, task, direct, hotfix or any other. Deletion happens only on the owner's explicit, branch-by-branch decision. Any remote "delete branch after merge" setting stays off (set up in M1).
- **Why:** The owner may want to revisit completed work months later.

### D-118 · The orchestrator's role and limits
- **Status:** Confirmed, partly superseded by D-130, D-132 and D-133 · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **The orchestrator's role and limits** (workflow.md §13)

### D-119 · Task dependencies and shared files
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Task dependencies and shared files** are mapped before parallel work starts (workflow.md §13.2). Dependent tasks are never run in parallel.

### D-120 · Same automated checks at every merge level
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Automated checks are the same at every merge level**; what differs is the human verification (workflow.md §10.2)
- **Why:** The site is small, so the full suite is cheap, and nothing passes at task level only to fail on develop.

### D-121 · Merge commits only; release tags
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 8
- **Decision:** **Merges keep history:** merge commits only, with no squashing and no rebasing of shared branches. **Each release is tagged on `main`** (e.g. `v1.0`) as part of the approved release.
- **Alternatives considered:** Squash merges.

---

## Step 9: multi-conversation collaboration
Approved by the owner on 2026-12-12. Full detail is in [process/collaboration.md](process/collaboration.md).

### D-122 · Roles are hats, not standing conversations
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **Roles are hats, not standing conversations.** Every session or subagent works in **one declared role per task**, and its brief names it. The role sets what it reads first and what it may change (collaboration.md §2).
- **Why:** Keeps the owner as the single owner of every doc (D-018) and avoids long-running role sessions whose context goes stale.
- **Alternatives considered:** Standing conversations, one per role.

### D-123 · Context loads in tiers
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **Context loads in tiers.** <br>1. Always: `CLAUDE.md`, which loads `STATUS.md`. <br>2. Then the brief, plus the PCR record if there is one. <br>3. Then only the docs the brief lists. <br>Anything else is read only when a question comes up.
- **Alternatives considered:** Reading every doc each time.

### D-124 · Brief template
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **Briefs use a fixed template** (collaboration.md §4), stored in the PCR record, or in the conversation for a direct branch. No agent starts without one.
- **Alternatives considered:** Briefs written fresh each time.

### D-125 · Hand-off format; commit before handing off
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **Hand-offs use a fixed format** (collaboration.md §5), and every task ends with one. <br>• Before handing off, the task agent commits its completed or partial work on its own branch, including blocked work that's worth keeping. <br>• If it can't commit safely, it lists the uncommitted changes and leaves the worktree untouched. <br>• A blocked task with no changes returns only its blocker report. <br>• The orchestrator records each hand-off in its PCR record (D-119).
- **Alternatives considered:** Freeform chat summaries.

### D-126 · Subagents vs separate sessions
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **Subagents vs separate sessions** (collaboration.md §6). <br>• **Subagents** do the tasks inside a PCR, and the reviews. <br>• **Separate sessions**, each in its own worktree, do work with its own result: another PCR, a direct branch, content work. <br>• Planning stays in the primary session. <br>• No two writers ever share a checkout.
- **Alternatives considered:** Separate sessions only; subagents only.

### D-127 · Independent review
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **Independent review.** <br>• **Code and UI tasks:** a fresh **QA & Review** subagent reviews each task. <br>• **Every PCR:** the same kind of reviewer checks the PCR before its merge into `develop` is recommended. <br>• **Docs-only and content changes on a direct branch:** the orchestrator's review plus the owner's is enough. <br>The reviewer receives the **exact commit that was handed off** and the hand-off. It inspects them **read-only**, and returns a review report to the orchestrator. Any fixes are made by the original development agent, or a newly assigned development task, on the same task branch, and then the work is reviewed again. **The reviewer never modifies the implementation.**
- **Why:** Whoever directed or wrote the work tends to miss the same things.
- **Alternatives considered:** Orchestrator-only review.

### D-128 · End-of-session routine
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **End-of-session routine, with no separate log** (collaboration.md §9). Only the primary session touches canonical documents. Nobody ever discards, resets or removes a worktree that holds work.
- **Alternatives considered:** A session-log file per session.

### D-129 · When blocked, stop and report
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **When blocked, stop and report** (collaboration.md §10). The agent first keeps any work worth keeping (D-125). Conflicts follow D-133.
- **Alternatives considered:** Allowing small declared fixes outside the task.

### D-130 · STATUS ownership and update types
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **STATUS ownership and update types.** Only the primary session edits `STATUS.md`. PCR sessions keep their progress in their PCR record, and may propose STATUS updates in their hand-off. <br>• **Operational updates** need no separate approval of their content: factual progress, completed steps, the current milestone, blockers, open questions as reported, next actions. The primary session makes them when merges or milestones happen, and at the end of its working sessions. <br>• **Substantive changes** always need the owner's approval first: anything that changes approved scope, requirements, decisions, architecture or project direction. <br>• **A STATUS update never makes, or implies, a decision that hasn't been approved.** Genuine conflicts follow D-133. <br>Like every change, STATUS edits go through the primary session's `docs/` branch, and **merging that branch still needs approval** (D-103, D-107). <br>This partly supersedes D-018, D-106 and D-118 on STATUS.

### D-131 · Worktree ownership and review boundaries
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **Worktree ownership and review boundaries** (clarifies D-116). <br>• **One active writer per worktree at any time.** A newly assigned development agent takes over a task's worktree only after the previous agent has stopped and its work is committed or reported. <br>• **The main checkout belongs to the primary session.** Every PCR branch is checked out in its own orchestrator worktree, and task merges into the PCR happen there. <br>• **The reviewer gets a detached review worktree** at the **exact handed-off commit**, never the moving branch tip and never the author's worktree. Commits made after the hand-off need a new hand-off and a new review. The review worktree is removed once it's clean, and no branch is created for it.

### D-132 · Central ownership of canonical documents
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **Central ownership of canonical documents** (collaboration.md §7). <br>• **The primary session is the only editor** of canonical documents. That's an administrative duty, not decision-making authority. <br>• Other sessions **propose** changes in their hand-off or PCR record. <br>• Canonical edits are made **only after the owner approves or confirms them**. The one exception is operational STATUS updates (D-130). <br>• **Decisions:** proposals carry a temporary label, e.g. `PCR-timeline/P1`. A permanent D-ID and the log entry come **only after the owner confirms**. <br>• **Not covered:** PCR records stay with their orchestrators. **Content data**, meaning the actual entries, photos, media and copy, goes through the normal feature, PCR or direct workflow, owned by the task that changes it (D-119), and never needs the primary session. <br>• **How canonical edits land:** on the primary session's single open `docs/` branch. If that branch is behind `develop`, it's **brought up to date with an owner-approved sync merge first** (collaboration.md §7). <br>• **This supersedes** D-106's shared-doc rule, and partly supersedes D-018 ("new decisions go in this log as Proposed") and D-118's shared-doc duty.
- **Why:** Parallel sessions editing shared documents would compete; centralising the edits keeps one canonical version while the owner keeps every decision.
- **Alternatives considered:** Each orchestrator editing shared docs on its PCR branch (D-106 as first written); only the listed process docs canonical, specs edited on PCR branches.

### D-133 · The owner decides every conflict
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 9
- **Decision:** **The owner decides every conflict** (collaboration.md §8). <br>• When parallel work exposes conflicting requirements, decisions, architecture or changes to a canonical document, **all work affected stops**. That includes conflicts between parallel PCRs, and between an agent's work and approved requirements or decisions. <br>• Agents report the competing proposals. They never choose a resolution, build a workaround or change scope. <br>• **The primary session presents** the alternatives, their consequences, and its recommendation. **It never resolves the conflict.** <br>• **The owner decides.** The primary session then updates the canonical documents. <br>• Affected work resumes **only on the owner's direction**. Unaffected tasks continue.
- **Why:** The owner wants to be the final decision-maker whenever parallel work exposes conflicting requirements, decisions, architecture or document changes.

## Step 10: technology evaluation and selection

### D-134 · How tools were evaluated
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **Gate, then compare** (tech/evaluation.md §1). A tool must first pass the gate: it may not break any approved requirement or decision. Tools that pass are compared by familiarity, performance, accessibility, the tool's health, cost, and how easy it is to switch away.
- **Why:** The owner chose it; it leaves a clear record of why each tool was picked and that none breaks an approved decision.
- **Alternatives considered:** Simple pros and cons.

### D-135 · App stack and routes: TypeScript and Next.js, static export only
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **TypeScript and Next.js (App Router), built with static export only** (tech/evaluation.md §2). <br>**Not allowed:** request-time rendering, middleware, ISR, server routes (apart from GET routes pre-built at build time), the Next image optimiser, Cache Components and Partial Prefetching. <br>**Route generation:** every published project and trip page is listed and generated at build time with `generateStaticParams` from the pipeline's published data. Those dynamic routes set `dynamicParams = false`, so an unlisted path never triggers request-time rendering: it isn't in the output, so it gets the 404. Section pages are static routes.
- **Why:** The owner's choice. Static export keeps the static core (D-024, D-069) without a live server.
- **Alternatives considered:** TypeScript + React + Vite (first recommended); TypeScript + Preact + Vite; TypeScript + Svelte + Vite; TypeScript + Angular.

### D-136 · Page model: pre-rendered static pages with in-browser navigation
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **Supersedes D-061.** Pre-rendered static pages, with navigation in the browser. D-061's goals stay: smooth tab switching, and state carried across tabs by a root layout that never reloads. <br>**Effects:** <br>• Search engines get each page's own HTML. <br>• Previews still use one card (D-043). <br>• Without scripts, visitors see the pre-rendered pages, which meets and exceeds D-063. <br>• Every listed address opens directly, on refresh, and through the browser's back and forward buttons. D-062's rules are unchanged. <br>• **Unknown addresses:** the exported `404.html` is served with a **real HTTP 404 status**. There's **no catch-all rewrite to the app**. This settles the D-062 hosting item deferred to Step 10, and removes D-061's accepted soft-404 risk.
- **Why:** Next.js conflicts with D-061's pure single-page app. The owner chose static export, which keeps D-061's goals and changes only its mechanism.
- **Alternatives considered:** Next.js as a pure single-page app (keeps D-061 but fights the framework); going back to React + Vite to keep D-061 exactly.

### D-137 · Routing
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** App Router folders map to D-065's addresses. The Navigation module adds D-062's own rules: moving focus and announcing the page, sending the *page viewed* announcement, and changing only the fragment with no history step for anchored entries.
- **Why:** The owner pointed out Next.js already has a router; D-062's own rules sit on top of it in the Navigation module.
- **Alternatives considered:** Pages Router + Navigation layer. (For the earlier React + Vite option: an own small router; React Router.)

### D-138 · Styling: SCSS Modules
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **SCSS Modules.** Sass is used for helpers only (the breakpoint, reduced motion, focus, scrap rotation), never for design values. Design tokens are CSS custom properties (D-070). Fonts are served from the site with `next/font/local`, trimmed to Latin (D-072).
- **Why:** The owner wanted SCSS or plain CSS. SCSS Modules was recommended so the breakpoint and reduced-motion queries aren't repeated by hand.
- **Alternatives considered:** Plain CSS Modules. (Earlier options: CSS variables + CSS Modules; Tailwind; CSS-in-JS.)

### D-139 · Content files and parsing
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **Markdown with YAML front matter**, one file per entry, parsed with unified/remark using **remark-frontmatter** and **remark-directive** (`:::` blocks). The pipeline parses each file into a **structured tree first**, then runs contract-specific parsing and validation on that tree: required prose headings, supported blocks and their fields. **No regular expressions are used to validate blocks.** Settles D-057's file format; the templates become ready-to-copy files in M1.
- **Why:** One file per entry is easy to write. The owner's senior-engineering review asked for named parsers and validation on a parsed tree, not regular expressions.
- **Alternatives considered:** MDX (breaks the no-code-in-content rule, D-044 and D-094); YAML only.

### D-140 · Zod is the authoritative publishing validator
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **Zod is authoritative.** A JSON Schema export gives the future dashboard the structural contract, as far as JSON Schema can express it (D-058). Cross-entry rules, publishing rules (D-055) and custom checks stay authoritative in the pipeline; JSON Schema doesn't reproduce them. The export **fails, or lists explicitly, any Zod feature it can't represent**. Nothing is silently dropped.
- **Why:** One definition gives TypeScript types and publish checks. The owner's review limited what the JSON Schema export promises.
- **Alternatives considered:** Valibot; JSON Schema + Ajv.

### D-141 · Photos: sharp and exifr
- **Status:** Superseded by D-152 (was Confirmed) · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** sharp produces a few widths in AVIF and WebP and strips all metadata. exifr then verifies every published photo, and the publish fails if any location or device data is left. Images load lazily, independent of data prefetching.
- **Why:** Enforces D-056's privacy rule, with an independent check after stripping.
- **Alternatives considered:** ImageMagick.

### D-142 · Data loading and prefetch
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **Resolves D-068; partly supersedes D-059 and D-064 (wording about data files).** <br>• Each page carries only its own data; Home loads only its own at first. <br>• The navigation tabs don't use default viewport prefetching. <br>• The four other sections' page data is prefetched automatically after Home's `load` event by a deterministic trigger in the Data access module's prefetch policy: where `requestIdleCallback` is supported, it's called on `load` with `{ timeout: 2000 }` (it runs at the first idle period or, at the latest, when the timeout fires; a long task already running can still delay it); where it isn't supported (feature detection, not browser name), a fixed 1 s `setTimeout` after `load`. Always the same four routes, in the same order. <br>• The trigger doesn't guarantee these prefetches fall inside any tool's "load finished" point; the NFR-PERF-02 measurement waits for them explicitly. <br>• Project and trip pages may be prefetched when their links come into view. <br>• Images stay lazy and are never fetched by data prefetching. <br>• The data travels inside each page's files, not as separate published data files. D-059's and D-064's rules stay: only published content is public, and verify scans everything that's output. <br>• NFR-PERF-02 stays advisory (D-082).
- **Why:** First visits load only their own page while tab switches stay fast. The owner's review required a deliberate strategy rather than Next.js defaults, and a measurement that waits for the prefetches.
- **Alternatives considered:** All at once; on demand only.

### D-143 · Hosting: Vercel Hobby, with conditions
- **Status:** Confirmed, partly superseded by D-154 (its M1 checks move to M5) · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **Vercel (Hobby plan).** Vercel serves the generated static route files directly and serves the generated `404.html` with an **HTTP 404** for unknown paths; **no catch-all rewrite** (D-136). Clean addresses without `.html` are configured and checked in M1. Static output only, no Vercel server features (D-024, D-069). Deployed from GitHub Actions with `--prebuilt`, with Vercel's Git deployments off. **Staging (D-105):** a protected preview from `develop` at its Vercel address, no custom staging domain, `noindex`. Headers come from Vercel's config. **Eligibility:** Hobby is for personal, non-commercial use; it's confirmed before production use and the terms are rechecked in M1. If the portfolio's use becomes commercial, the plan or host is reassessed (an owner decision).
- **Why:** The owner's choice. The owner's review added the Hobby eligibility condition and the static-hosting and 404 rules.
- **Alternatives considered:** Cloudflare (first recommended); Netlify; GitHub Pages.

### D-144 · Repository, CI, deployments and credentials
- **Status:** Confirmed, partly superseded by D-150 · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** A private GitHub repository, automatic branch deletion off (D-117), with GitHub Actions. The full suite (D-120) runs on every branch. **Each credential is given to a job only for its purpose**, not because the job runs on `develop` or `main` (table in tech/evaluation.md §8 and workflow.md §16): <br>• Task, direct and PCR branches: checks with fixtures and sample photos; no Drive federation, no Vercel token, no deployment. <br>• `develop`: the content-build job alone gets Drive federation (`drive-content` environment); the staging-deploy job alone gets the staging Vercel token (`staging` environment, `develop` only). <br>• `main` before the approved v1 release: the content-build job gets Drive federation; **no Vercel token and no deployment** (D-104). <br>• `main` after the v1 release: the production-deploy job gets the production token (`production` environment, `main` only), created as part of the owner-approved v1 release (D-107). <br>Staging and production use separate tokens. Turning on production deployment is a settings change that needs the owner's approval. Vercel's Git deployments stay off.
- **Why:** The owner chose GitHub and GitHub Actions. The owner's review separated checks from deployments and each credential from the others.
- **Alternatives considered:** GitLab; the host's own builds.

### D-145 · Originals in a private Google Drive, through the Drive API
- **Status:** Superseded by D-152 (was Confirmed) · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **Supersedes D-100; partly supersedes D-099 (originals aren't in the repository) and D-056 (originals are referenced by their entry, not stored with it; its privacy rules are unchanged).** <br>**Access:** a dedicated read-only service account, used through **GitHub Actions OIDC with Google Workload Identity Federation and service-account impersonation**; no long-lived key. The federation's attribute condition restricts it to this repository, the trusted content-build workflow file, the `develop` and `main` branches and the `drive-content` environment, with no broad identity-pool access. Local preview uses the owner's own read-only Google sign-in. <br>**Rules:** entries refer to originals by stable Drive file ID; originals are never publicly shared; the publish fails if a referenced original is missing or publicly shared; processed photos are cached by checksum. M1 verifies the service account can reach the folder and read its files. <br>**Accepted trade-off:** originals are outside Git history.
- **Why:** The owner chose Drive only, through the API. The owner's review replaced a stored key with OIDC and Workload Identity Federation.
- **Alternatives considered:** Git LFS for originals used on the site plus a Drive archive (first recommended); Git LFS for everything; Drive share links (ruled out: originals carry location data).

### D-146 · Quality tools
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** Vitest; Playwright (Chromium) for the content-only check, D-062 navigation, HTTP status checks and the **authoritative NFR-PERF-02 transfer measurement** (tech/evaluation.md §6), which also feeds the D-067 warning; axe-core; **Lighthouse CI** following NFR-PERF-01 exactly as approved: blocking lab checks for LCP ≤ 2.5 s and CLS ≤ 0.1 on every section page, plus the lab blocking-time proxy (≤ 200 ms) that NFR-PERF-01 defines, with the manual interaction test kept as a MAN check. Lighthouse doesn't measure INP and no lab figure stands in for it; INP ≤ 200 ms at the 75th percentile is a post-launch real-user target, not a gate. Lighthouse CI also gives an independent weight report. dependency-cruiser (D-085, D-094); ESLint and Prettier; strict TypeScript.
- **Why:** Covers every automated check in the Definition of Done. The owner's review corrected the INP wording and made the CDP measurement authoritative.
- **Alternatives considered:** Jest + ESLint boundary rules.

### D-147 · No analytics in v1
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** **No analytics in v1. Defers D-039** to a later release, with its group chosen at the post-launch review (D-112). NFR-PRIV-01 stays unchanged. The module boundary (D-069) and the announcements interface (D-092) stay: Navigation still sends *page viewed* and *entry opened*, and nothing listens in v1. Future analytics must meet NFR-PRIV-01 as written, or the owner decides otherwise. A 24-hour visitor hash (as in Vercel Web Analytics) doesn't count as anonymous.
- **Why:** The owner's senior-engineering review asked for no analytics in v1, NFR-PRIV-01 unchanged, and no description of a short-lived visitor hash (as Vercel Web Analytics uses) as anonymous.
- **Alternatives considered:** Vercel Web Analytics (chosen in round 4, then withdrawn); Plausible; self-hosted Umami.

### D-148 · Sessions tooling
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** Claude Code's built-in tools for starting sessions and messaging between them. Its worktree features are used only where they keep D-116 and D-131; otherwise plain `git worktree`. Settles how messages travel between sessions (collaboration.md).
- **Why:** Built in, so there's nothing extra to run.
- **Alternatives considered:** The owner relaying messages by hand.

### D-149 · Runtime and package manager
- **Status:** Confirmed · **Date:** 2026-12-12 · **Step:** 10
- **Decision:** Node's current LTS release and **npm** with a committed lockfile. Exact versions are locked in M1.
- **Why:** The owner accepted the recommendation: npm ships with Node.
- **Alternatives considered:** pnpm.

---

## M1 (2026-12-13)
Recorded when the M1 plan (Revision 4 with corrections C1–C10) was approved. The owner confirmed all three entries explicitly.

### D-150 · Credentials on GitHub Free
- **Status:** Confirmed, partly superseded by D-153 (the private-repository control) · **Date:** 2026-12-13 · **Step:** M1
- **Decision:** **Partly supersedes D-144** (its GitHub environments and Drive federation parts). <br>• A private repository on GitHub Free has no environments or environment secrets, so **none are used**. <br>• **One credential before v1:** `VERCEL_TOKEN_STAGING`, a **repository-level secret**. Only the `deploy-staging` job of the content-build workflow references it. That job runs only after a successful build from a push to `develop`, and checks the ref and event first. <br>• **Residual risk, accepted for M1:** a repository-level secret isn't technically limited to a branch, workflow or job. A workflow added or changed on any pushed branch could read it if written to. <br>• **Compensating controls (detective, not a hard boundary):** a full-suite guard fails if any other job references the token; QA reviews every change under `.github/`; the repository stays private with write access limited to trusted contributors; staging stays behind Vercel Deployment Protection. <br>• **No Google credentials and no OIDC:** no Google Cloud project, service account, Drive API, Workload Identity Federation, Google variables or secrets; no job requests `id-token: write` for media. <br>• D-144's other rules stay: checks run on every branch without secrets; deployments come only from `develop`, and from `main` after v1; Vercel's Git deployments stay off. <br>• **No production token or production deployment before v1.** How production is protected then is an owner decision.
- **Why:** The owner chose to stay on GitHub Free and accepted the residual risk of a repository-level secret, with the compensating controls. The owner's review required the risk to be stated plainly, not described as a technical restriction. D-152 then removed every Google credential.
- **Alternatives considered:** GitHub Pro with environment secrets and deployment branch rules.
- **Details:** [tech/evaluation.md](tech/evaluation.md) §8 · [process/workflow.md](process/workflow.md) §16

### D-151 · Content sources before real content
- **Status:** Confirmed · **Date:** 2026-12-13 · **Step:** M1
- **Decision:** **Clarifies D-105, D-113 and D-144.** An empty content store can't pass D-055 (for example, exactly one featured published project), so: <br>• The source is chosen by one function, `resolveSource()`, from the **CI run context** (checks, `develop`, `main` or release), which can't be overridden, and a **committed, reviewed `config/content-phase.json`** (`pre-content` or `content`). CI rejects source flags and environment-variable overrides. Local preview flags may choose local content; local output is never deployed. <br>• **Local preview:** fixtures by default; the owner's local content with `--content`. **Checks:** fixtures; real content also checked, non-blocking in `pre-content`, blocking in `content`. **`develop`:** fixtures with a visible **SAMPLE DATA** banner in `pre-content`; published real content in `content`; protected staging either way. **`main`:** no content build in `pre-content`; real content in release mode in `content`; no deployment before v1. **Release:** not permitted in `pre-content`. <br>• **Release mode** is set by the CI context, never by a flag. It refuses any file under `fixtures/`, fails if the output contains a fixture ID or the banner marker, and fails in phase `pre-content`. <br>• **M4 switch:** once real content passes every D-055 check, a `feature/content_phase_switch` branch changes only `config/content-phase.json`; checks run on real content in full and blocking; QA reviews it and the owner approves the merge. Returning to `pre-content` is also a reviewed change the owner approves. <br>• CI never depends on external media hosts being reachable.
- **Why:** Lets M1 put a working skeleton on staging before real content exists, without any way for fixtures to reach a release. The owner's review required the source to be chosen by context and a reviewed file, not by a free variable.
- **Alternatives considered:** An unrestricted source variable in CI (revision 2 of the M1 plan, rejected by the owner).
- **Details:** [process/workflow.md](process/workflow.md) §7, §16

### D-152 · External media references
- **Status:** Confirmed (the owner's decision) · **Date:** 2026-12-13 · **Step:** M1
- **Decision:** **Supersedes D-145, D-141 and D-056. Partly supersedes D-055** (its media-exposure error), **D-099** (originals), **D-059** (the media stage and published photos in the output), and **D-069** and **D-097** (Films added to the media stage). <br>• Images and videos are **hosted externally** and referenced by **public URLs**. No private Google Drive for media, and no replacement storage provider or media service. <br>• Content stores the reference; the static site uses it directly; the visitor's browser loads media from the host. mySpace **doesn't download, transform, re-encode or strip metadata** from media, and runs no image proxy or runtime optimiser (static export, D-135). <br>• **Images in v1:** URL, alt text (required unless marked decorative), decorative flag, optional caption. The 8 entry types and 11 blocks don't change. Published image URLs must be valid **HTTPS**; unsafe schemes, malformed URLs and known sharing-page links (not direct images) are errors; missing alt text is an error. Hosts don't need to be reachable during CI. <br>• **Rendering:** photo slots keep their fixed shapes (D-080), so layout shift is controlled without width or height fields. <br>• **Videos:** external hosting is the direction when an approved video feature arrives. **No video field in v1** (Films stay deferred). A future video contract must define supported providers and embed behaviour; arbitrary HTML or iframe markup is never rendered. <br>• **The owner is responsible** for preparing media before publishing it: location and device data removed, sized and compressed, and kept available at a stable URL (NFR-PRIV-03, rewritten).
- **Why:** The owner's product decision: media management by external links, with no Google Drive or Google Cloud infrastructure.
- **Alternatives considered:** Private Google Drive originals read through the Drive API with Workload Identity Federation (D-145).
- **Accepted trade-offs:** host availability and URL stability become dependencies; image size and compression affect LCP; third-party hosts see visitor requests; mySpace can't strip metadata from files it never processes; ordinary sharing links aren't direct image URLs.
- **Details:** [product/content-model.md](product/content-model.md) §8 · [tech/evaluation.md](tech/evaluation.md) §9

### D-153 · Public repository until private content is ready
- **Status:** Confirmed, partly superseded by D-157 (its timing and reminder) · **Date:** 2026-12-14 · **Step:** M1
- **Decision:** **Partly supersedes D-150** (its "the repository stays private" control). <br>• The repository is **public** for now. The owner made it public on 2026-12-14 so CI runs can be read without signing in. <br>• **While it is public, nothing personal or confidential is committed:** no phone number, private contact details, confidential ION details or unpublished personal material. A repository's history stays public even after it goes private, so this rule applies to every commit made while public. <br>• It goes **private before any such content is added**, and at the latest before M4 (real content). The owner switches it; the primary session reminds the owner before the first real-content branch. <br>• The staging token's compensating controls become: the full-suite credential guard; QA review of every `.github/` change; write access limited to the owner; Vercel Deployment Protection on staging; and GitHub withholding secrets from workflows started by forks. The residual risk D-150 accepted is otherwise unchanged.
- **Why:** The owner wanted CI results readable without signing in, and the repository holds no private information yet. Making it private again later is a settings change; committing private data while public isn't reversible.
- **Alternatives considered:** Keep it private (D-150 as written) and read CI runs signed in.
- **Details:** [process/pcr/PCR-m1_foundations.md](process/pcr/PCR-m1_foundations.md) (owner decisions, 2026-12-14)

### D-154 · Staging deferred to v1 release prep
- **Status:** Confirmed · **Date:** 2026-12-14 · **Step:** M1
- **Decision:** **Partly supersedes D-105** (staging from `develop` starts at M5, not M1) **and D-143** (its "configured and checked in M1" and "rechecked in M1" parts move to M5). <br>• **No Vercel setup and no staging until M5** (v1 release prep). Phase B's Vercel part, the `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` variables and the `VERCEL_TOKEN_STAGING` secret all wait until then. <br>• **M1 to M4 are verified locally**: the full suite and its test server, which serves the export the way Vercel is configured to (clean addresses, a real 404, no rewrites), plus local preview. <br>• **The Vercel-only checks run at M5**, before the release gate: Hobby eligibility, the token-free prebuilt deploy, clean addresses and headers on Vercel, the real 404 status, sign-in on the protected preview, `noindex`, the HTTP/2 measurement and external images on the host. <br>• Until the owner sets the Vercel variables, CI skips `deploy-staging` on a push to `develop`; the `build` job still runs. Setting both variables turns the deploy on, with no workflow change. <br>• Vercel Hobby stays the host (D-143), and the CI and credential design (D-150, D-151, D-153) is unchanged; it simply isn't exercised until M5.
- **Why:** The owner's call: staging isn't needed while the site is a skeleton and the work is being checked on localhost, so the Vercel setup can wait until the v1 release.
- **Alternatives considered:** Staging at M1 as planned (D-105, roadmap). Deferring, but setting up Vercel once before M4 so a hosting surprise shows up earlier (offered; the owner chose M5).
- **Accepted trade-offs:** a difference between Vercel and the local test server would show up only at M5, close to launch. Until M5 nobody reviews the site on a shared address; real content (M4) is reviewed in local preview.
- **Details:** [process/roadmap.md](process/roadmap.md) §1 · [tech/evaluation.md](tech/evaluation.md) §14 · [process/workflow.md](process/workflow.md) §7

## M2 (2026-12-15)
Recorded when the M2 plan (Revision 3) was approved. The owner confirmed all three entries explicitly.

### D-155 · One folder per component
- **Status:** Confirmed · **Date:** 2026-12-15 · **Step:** M2
- **Decision:** <br>• **Each component has its own folder** holding its `.tsx` and its `.module.scss`. A `.module.scss` is **imported only by its own component** (owner, 2026-12-14). <br>• **A component** is a `.tsx` file that exports a React component. Its folder is named in kebab case (`tabs/Tabs.tsx`), and **one folder holds one component**: components are never grouped, even when they share styles. <br>• **No empty stylesheets:** a component with no styles of its own has its folder without a `.module.scss`; the stylesheet is added when it gets styles. <br>• **`index.ts` is each folder's public face.** Other code imports the folder's `index.ts`, never the `.tsx` inside it. <br>• **Non-component modules** (`.ts` files that export functions or data, such as `_data/load.ts`) aren't components: they stay as plain modules at their area's level, outside this rule. <br>• **Shared styling** never imports another component's stylesheet. Shared values are CSS custom properties from the tokens (D-070); a shared style pattern is a Sass mixin in `src/design-system/helpers/` (patterns only, never values); a shared visual piece becomes its own design-system component, used by composition. <br>• **Enforced:** dependency rules (a stylesheet imported only from its own folder; component folders entered only through `index.ts`) and a test that refuses any Sass `@import`, and any `@use` or `@forward` other than the helpers.
- **Why:** The owner prefers each component's code and styles kept together in their own folder. One component per folder keeps the ownership of every style clear.
- **Alternatives considered:** One stylesheet per component in a flat folder (proposed first); grouping closely related components, such as `SiteLink` and `ExternalLink`, in one folder with one stylesheet (proposed in Revision 2; the owner chose one folder per component).
- **Details:** [architecture/modules.md](architecture/modules.md) §16

### D-156 · Components in M2 and M3
- **Status:** Confirmed · **Date:** 2026-12-15 · **Step:** M2
- **Decision:** **Clarifies D-110's "components" for M2 and M3.** <br>• **M2** builds the reusable, content-agnostic design-system **primitives**, which take plain values (modules.md §4): status label, chip, red-pen aside, place list, the photo slot with its caption, the scrap pieces and the scrap layer, placement, motion styles, and the frame pieces. <br>• **M3** builds the **entry components** (project card, trip card, exhibit card, Timeline row, case-study panel, build-log entry, ticket, the receipt variants), each in the M3 PCR of the section that first uses it, from the primitives. They are still design-system components that take plain values; the entry presenters map contract data onto them (modules.md §6). <br>• The M2 milestone's scope is unchanged.
- **Why:** Entry components are designed best against the section layout that uses them, and nothing is built ahead of its use. M2 stays smaller.
- **Alternatives considered:** Build every entry component in M2, before any section uses it.
- **Details:** [process/roadmap.md](process/roadmap.md) §1

### D-157 · Repository visibility at the v1 release, and what may be committed while public
- **Status:** Confirmed · **Date:** 2026-12-15 · **Step:** M2
- **Decision:** **Partly supersedes D-153** (its "private before any such content is added, and at the latest before M4" timing, and the reminder before the first real-content branch). <br>• **Visibility is decided at the v1 release stage.** Until then the repository may stay public, and the question isn't raised again before M4. D-153's compensating controls for the staging token are unchanged. <br>• **May be committed while public:** real portfolio content **intentionally approved for publication**: entries, copy and blocks written to be published; the published contact links (the résumé Gmail, LinkedIn, GitHub, LeetCode, the public résumé link); public photo URLs with their alt text and captions; employer and project details in the form approved for the public site (for ION, relative metrics only). <br>• **May not be committed while public:** private contact details (the phone number, NFR-PRIV-02; a home address; any email other than the published one); secrets (tokens, keys, credentials); confidential employer information (absolute metrics, internal system or client names, non-public plans); unpublished or private material (drafts, notes or photos not approved for publication, private documents). Drafts are visible in a public repository even though the site doesn't publish them, so a draft is committed only if its content could be public. <br>• **Before every push:** the pipeline's phone check in the suite; a repository search for the phone number and for any email other than the published one; a search for secret patterns; and, for branches with real content, the owner confirms the content is approved for publication and ION material keeps to relative metrics.
- **Why:** The owner's direction: keep CI readable without signing in and decide visibility with the release, without blocking real content in M4. History stays public, so the commit boundary still applies to every commit.
- **Alternatives considered:** Keep D-153's timing (private at the latest before M4).
- **Details:** [STATUS.md](STATUS.md) (version control)

### D-158 · M3 runs in three waves
- **Status:** Confirmed · **Date:** 2026-12-20 · **Step:** M3
- **Decision:** **Partly supersedes D-111** (its one-section-at-a-time sequence). <br>• M3's section PCRs run in **three waves**: **wave 1** Workbench and project pages + Beyond Work and trip pages; **wave 2** Timeline + What's Next; **wave 3** Home. The two PCRs of a wave run side by side. <br>• **A wave starts only once both PCRs of the previous wave are merged into `develop`.** Waves never overlap, so anything a later wave extends is extended in sequence. <br>• Within a wave, no file is owned by both PCRs (D-162), and no PCR depends on an unmerged component of another. <br>• D-111's risk-first intent is kept: Workbench and Timeline lead their waves.
- **Why:** Sections that share no files can be built at the same time. The pairing puts each shared component (the receipt, the entry expansion) in one PCR at a time: Beyond Work is the first user of the receipt, so Timeline and Home extend it in later waves, as D-156 requires.
- **Alternatives considered:** D-111's sequence, one PCR at a time; waves pairing Workbench with What's Next and Timeline with Beyond Work (both would have built the receipt at once, M3 plan Revision 1).
- **Details:** [process/roadmap.md](process/roadmap.md) §2

### D-159 · One presenter per entry type and representation
- **Status:** Confirmed · **Date:** 2026-12-20 · **Step:** M3
- **Decision:** **Partly supersedes D-090** ("one presenter per entry type, with context variants"; the registry mapping only the type). <br>• **Each representation of an entry type has its own presenter**, taking exactly the published shape the contract defines for it (for example, the project card, project page, project Timeline row). Block and derived-view presenters are one each. <br>• **Folders (D-155):** `src/app/_presenters/`, flat, one folder per presenter: `<type>-<variant>-presenter` (`project-card-presenter`), `<type>-presenter` when the variant name equals the type (`ticket-presenter`), `<name>-presenter` for a block or derived view (`toolbox-presenter`). The component name is the folder name in Pascal case; type and variant words follow modules.md §6.1 (D-093). Presenters have no stylesheets. <br>• **Shared mapping** for one type's presenters is a plain `src/app/_presenters/<type>-values.ts` module that imports no component, added once two presenters need it (D-091). <br>• **The registry** (`src/app/_registry/registry.ts`) maps **(context, type)** to a presenter, as typed maps checked for every type of each context; an unknown type fails the build. <br>• **Dependency rules:** sections may import presenter folders, the registry, Behaviours and Navigation's public face; presenters may import the design system, the contract's published face, `_shared/`, `<type>-values.ts` and other presenter folders, and never sections, Behaviours, Navigation, App state, data access or the registry; only sections import the registry; Behaviours may import Navigation's and App state's public faces, never presenters or sections; plus a no-circular rule in `src/app/`. <br>• Unchanged from D-090: presenters hold no state and load nothing; the registry holds no logic; sections choose the context and mess level; mixed lists go through the registry; blocks and derived views use their presenters directly. D-155 and D-156 are unchanged.
- **Why:** The contract already gives every representation its own published shape. One presenter each keeps typing exact and dependency rules precise, and gives parallel tasks and PCRs files of their own. Duplication is controlled by the values modules and D-091.
- **Alternatives considered:** One presenter per type with a `variant` prop (D-090 as written); one file per type mapping variant names to separate component folders.
- **Details:** [architecture/modules.md](architecture/modules.md) §5, §6, §16

### D-160 · Sample fixtures: ownership and the generated published sample
- **Status:** Confirmed · **Date:** 2026-12-20 · **Step:** M3
- **Decision:** <br>• **One groundwork task (G1)** before M3's first wave sets up the shared fixture structure, per-type test builders and the baseline wave-1 cases. It isn't repeated: after it, **each PCR adds the content fixtures for its own types** and owns its component and presenter tests. <br>• **`fixtures/published/sample-site.json` is a generated, reviewed snapshot.** It's rewritten from `fixtures/content/valid/` by `npm run fixtures:published` and is never edited or merged by hand; a test keeps it equal to the resolver's output. When two PCRs of a wave both change it, the one that merges second takes an owner-approved sync merge of `develop`, reruns the command and runs the suite. <br>• All fixtures stay synthetic, under the SAMPLE DATA banner.
- **Why:** Every content fixture change also changes the published sample. Generating it removes the one file that would otherwise make parallel PCRs wait for each other or merge JSON by hand.
- **Alternatives considered:** G1 owning every fixture change (a permanent bottleneck); keeping the sample hand-written.
- **Details:** [process/workflow.md](process/workflow.md) §13.2

### D-161 · Entry expansion: modes and defaults
- **Status:** Confirmed · **Date:** 2026-12-20 · **Step:** M3
- **Decision:** <br>• **Without JavaScript, every build-log entry and case study is fully visible.** Collapsing exists only when scripts run, and is decided before first paint, with no flash or layout shift. <br>• **Project page (addressed):** the newest build-log entry is expanded by default and the rest collapsed. One entry is open at a time, because Navigation owns which anchored entry is open. Opening an entry sets the fragment to it and sends *entry opened*; closing clears the fragment; neither adds a history step (FR-GLB-11). The default applies until the visitor first opens or closes an entry on that page view; from then on the fragment alone decides. A direct fragment opens that entry instead of the default. <br>• **Workbench featured excerpt (local):** the newest three build-log entries, collapsed by default, each opening on its own. Expansion is local only: no fragment change and no *entry opened*. Each excerpt links to its full project-page address. <br>• **Timeline case studies (addressed):** all collapsed by default, following FR-TL-02 and FR-GLB-11. <br>• **Who does what:** design-system components render the default state and the toggle with plain values and hold no state; Behaviours' entry-expansion component keeps the state after hydration, through Navigation's public face in addressed mode and on its own in local mode. The expansion motion plays only when the visitor toggles.
- **Why:** It keeps the no-script promise of D-136 in full, keeps Navigation the only owner of anchored-entry state, and keeps a build-log entry's address on its project page (content-model §4.1).
- **Alternatives considered:** Several entries open at once on the project page (M3 plan Revision 2; it conflicts with Navigation owning which anchored entry is open); collapsed content hidden without scripts.
- **Details:** [design/design-system.md](design/design-system.md) §10; [architecture/modules.md](architecture/modules.md) §5

### D-162 · Ownership ledger for parallel PCRs
- **Status:** Confirmed · **Date:** 2026-12-20 · **Step:** M3
- **Decision:** **Refines D-119 and D-133 for PCRs that run side by side.** <br>• The plan keeps an **ownership ledger**: each shared component and shared test file has **one creating PCR** and an ordered list of **assigned extending PCRs**. A PCR extends a shared component or file only if the ledger assigns it; extensions happen in later waves, so they're always sequential, and the other PCR of the same wave never edits it. <br>• **Read-only to every PCR unless the ledger says otherwise:** `_shared/`, `.dependency-cruiser.cjs`, `package.json`, the existing design-system primitives and frame, the page-wide page tests, and another PCR's `<type>-values.ts` during the same wave. <br>• A need outside the ledger comes to the owner as a D-133 proposal before anyone edits. Promotion to `_shared/` (D-091) happens between waves, on a direct branch with its own approval. <br>• Each PCR's own components, presenters and section views belong to that PCR alone. The ledger itself lives in the milestone plan and the PCR records.
- **Why:** It keeps "no file owned by two PCRs at once" while letting a component grow variant by variant in the PCR that first uses each variant (D-156).
- **Alternatives considered:** Freezing every shared component once created; building shared components in groundwork tasks ahead of their use.
- **Details:** [process/workflow.md](process/workflow.md) §13.2

### D-163 · The torn map stays in tidy mode
- **Status:** Confirmed · **Date:** 2026-12-20 · **Step:** M3
- **Decision:** The torn map on Beyond Work (FR-BW-03) is a **record illustration, not a scrap**. Tidy mode keeps it, straightened. It stays hidden from screen readers; its places list, shown as text, carries the meaning (NFR-A11Y-02).
- **Why:** The map illustrates content (where the owner has been) rather than decorating it, and tidy mode removes only decoration.
- **Alternatives considered:** Treating it as a scrap, removed in tidy mode.
- **Details:** [design/design-system.md](design/design-system.md) §7
