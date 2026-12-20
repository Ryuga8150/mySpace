# Component and module organisation

> **Status:** Approved · **Planning step:** 7 · **Last updated:** 2026-12-20
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 7 was approved (D-085 to D-098).
> - 2026-12-12: Step 10 (D-137, D-142, D-145, D-146, D-147): Navigation built on the App Router; Data access owns the prefetch policy and page data travels inside page files; originals in private Drive; analytics deferred, with the announcements kept; guardrail tools named.
> - 2026-12-13: M1 (D-152): photos referenced by external URL; the pipeline has no media stage (§3); Films slot and pipeline ownership wording updated (§13, §15).
> - 2026-12-15: M2 (D-155): new §16 on component folders; §10 lists the rules that enforce it.
> - 2026-12-20: M3 plan (D-159, D-161): one presenter per entry type and representation, and a registry keyed by context and type (§5, §6); presenter and registry folders and their dependency rules (§10, §16); Behaviours' entry expansion and its two modes (§5).

How the code is organised: its parts, which way dependencies point, who owns what, and the rules that keep
the content-only rule (D-044) true. Modules are described by responsibility; the tools are in
[../tech/evaluation.md](../tech/evaluation.md) (Step 10).
Builds on [overview.md](overview.md) (Step 5) and [../design/design-system.md](../design/design-system.md)
(Step 6).

## 1. Principles
1. **Dependencies point one way.** Nothing depends on the app, and the design system knows nothing about
   entries (D-085, D-087).
2. **One owner for each piece of state and each behaviour.** Others contribute only through the owner's
   public face (D-089).
3. **One definition of the content** is shared by checks, pipeline and app (D-088).
4. **Organised by feature where it changes together, by layer where it's shared** (D-086).
5. **Nothing is built for later features** until their release (D-031, D-097).

## 2. Module map
```
CONTENT (data) ──read by──▶ PIPELINE ──produces──▶ pages with their published data ──loaded only by──▶ APP · data access
CONTRACT ◀── used by PIPELINE and APP (one definition of types, blocks, checks, data shape)
DESIGN SYSTEM ◀── used by APP (content-agnostic; tokens, components, scraps, motion styles, placement)

Inside the APP:
  frame · navigation · app state · data access · behaviours
  sections ──(entries)──▶ registry ──▶ entry presenters ──▶ design-system components
  sections ──(blocks, derived views)──▶ block and derived-view presenters ──▶ design-system components
  (later, not in v1) analytics ◀── listens to the announcements interface (page viewed, entry opened)
Nothing depends on the APP. Sections never depend on each other. Each module has one public face.
```

## 3. Top-level parts (D-085, D-088)
| Part | Holds | May depend on |
|---|---|---|
| **Content** | Entries and blocks: the content store. Photos are referenced by public HTTPS URL at their external hosts (D-152). | Nothing (data) |
| **Contract** | The single definition of entry types, blocks, fields, the checks (D-055) and the published data shape | Nothing |
| **Pipeline** | Check → resolve → build → verify (overview.md §4); photo references are checked, never downloaded (D-152) | Contract |
| **Design system** | Tokens, record components, scrap pieces, motion styles, placement | Tokens only |
| **App** | Everything that runs in the browser (§5) | Contract (data shape), Design system |

Nothing depends on the App. Everything lives in one private repository (D-099). Photos live at their
external hosts and are only referenced (D-152).

## 4. Design system layers (D-086, D-087)
| Layer | Holds |
|---|---|
| Tokens | Raw values and roles (D-070) |
| Record components | Frame pieces, cards, rows, panels, ticket, receipt, small parts (design-system.md §7.1) |
| Scrap pieces | Tape, staple, postmark, sticky backing, red-pen marks, highlighter, circled frame, textures (§7.2) |
| Motion styles | Motion tokens and the animation styles themselves (D-079) |
| Placement | The scrap placement calculation: seed string + context + mess level → placement (D-083) |

Components take **plain values** (title, date, status, image slot, etc.), never entries. That's why the
preview sheet can show them with no content at all.

## 5. App modules and what each owns (D-089)
| Module | Owns | Does not |
|---|---|---|
| **Frame** | Tabs, the tidy toggle *control*, résumé link, footer and clock, the 404 view, the console note | Hold tidy state (App state does) |
| **Navigation** | Built on the App Router (D-137) · browser history · the address and fragment · **which anchored entry is open** · page metadata and canonical · focus moves and page announcements to screen readers · **saving and restoring scroll position per history step** · sending the announcements (§8) | Animate anything |
| **App state** | Tidy-mode state · the record of which animations have played in this tab. **Public interface:** *should this animation play?* · *mark it as played* · *tidy on or off*. App state performs every update itself. | Anything else |
| **Data access** | The only loader of published page data · **the prefetch policy** (D-142): no prefetch on tab view; the four other sections after Home's `load` with a deterministic trigger; project and trip pages when their links come into view | Transform content (the pipeline did that), or fetch images |
| **Behaviours** | **When** animations trigger: settling, the red-pen circle, the page fade, the entry-expansion motion. They react to Navigation's page and entry changes, and use App state's interface to ask whether to play and to mark as played. **Entry expansion** (D-161) keeps build-log entries and case studies open or collapsed after hydration: in *addressed* mode through Navigation's public face (Navigation still owns which anchored entry is open); in *local* mode (the Workbench excerpt) on its own, with no address change or announcement. | Touch App state's record directly, or define animation styles |
| **Sections** | Home, Workbench, Timeline, Beyond Work, What's Next, plus the project and trip pages. Each decides what appears where, in which variant, and at which mess level. | Depend on another section (§7) |
| **Presenters** | Entry, block and derived-view presenters: contract data → design-system values (§6). One per entry type and representation (D-159) | Hold state or load data |
| **Registry** | The map from context and entry type to entry presenter (D-159) | Render, or contain logic |
| **Analytics** (later, not in v1: D-147) | Counting page views and entry openings, within NFR-PRIV-01 (D-039, deferred) | Get called by the core (§8) |

The design system owns animation styles and timings. The no-script fallback and the sitemap are pipeline
outputs (D-059). No module manages another module's state.

## 6. Registry, presenters and sections (D-090)
- The **registry** only maps a context (`timeline-row`, `teaser-row`) and an entry type to its entry presenter
  (D-159). Each context is a typed map that must cover every type that context can hold, and an unknown type
  fails the build.
- **Presenters** turn contract data into values for design-system components. **One presenter per entry type
  and representation** (D-159): each takes exactly the published shape the contract defines for that
  representation. The variants in §6.1 name the representations.
- **Sections** decide where an entry appears, in which variant and at which mess level.
- **Entries go through the registry**, because the Timeline and the Home teaser mix types. **Blocks and
  derived views** appear in fixed places, so sections use their presenters directly.

### 6.1 Entry types → presenters and variants
| Entry type | Variant → where it appears |
|---|---|
| **Role** | `timeline-row` (work track, holds its case studies) → Timeline · `teaser-row` → Home teaser |
| **Case study** | `collapsed` and `expanded` (in place, inside its role) → Timeline |
| **Education** | `timeline-row` (school track, with highlights) → Timeline · `teaser-row` → Home teaser |
| **Project** | `card` → Workbench shelves (status sets the shelf style, including the drawer) · `timeline-row` (builds) → Timeline · `page` → project page · `teaser-row` → Home teaser |
| **Build-log entry** | `log-item` (collapsed and expanded) → project page |
| **Trip** | `card` → Beyond Work · `timeline-row` (compact one-liner) → Timeline · `page` → trip page · `teaser-row` → Home teaser |
| **Ticket** | `ticket` (main or side quest, status, closed-by link) → What's Next |
| **Moment** | `timeline-row` → Timeline · `teaser-row` → Home teaser |

**Exhibits** don't need a variant for each entry type. The Exhibits block presenter uses the slot's headline and key-result phrase plus the linked entry's shared fields (title, date, address, D-052).

### 6.2 Blocks → where they're used (content-model §4.4: 11 blocks)
| Block | Used by | Displayed as |
|---|---|---|
| Site settings | Frame, Navigation (site metadata), Pipeline (preview card, home location, phone-check exceptions) | Configuration |
| Section pages (one per tab, plus the 404) | Each section and the 404 view: headline, intro, search description | Block presenter |
| Hero | Home | Block presenter |
| Now receipt | Home | Block presenter (receipt) |
| Exhibits | Home | Block presenter (exhibit cards) |
| Pad thai ledger | Beyond Work | Block presenter (receipt) |
| Badminton score sheet | Beyond Work | Block presenter (receipt) |
| Contact links | Frame (footer), Home | Block presenter (chips) |
| Toolbox order | Pipeline (orders the derived toolbox) | Configuration |
| Skills list | Contract checks | Configuration |
| Tags list | Contract checks | Configuration |

### 6.3 Derived views
**Derived views** are worked out by the pipeline (D-053) and shown by derived-view presenters:
- the toolbox receipt, shown on the Timeline (FR-TL-05)
- the torn map with its text list of places, shown on Beyond Work (FR-BW-03)
- the hero sub-line, used by Home's hero
- the teaser list, used by Home

## 7. Sharing rule (D-091)
Sections never depend on each other. Code stays in its section until a **second** section needs it, then
moves to the design system (if it's content-agnostic) or a shared app area.

## 8. Announcements interface (D-092)
A small, explicitly defined interface. **It's not a generic event bus or plugin framework.** Adding an
announcement is a deliberate change to this table.

| Announcement | Data | Sent by | When | Heard by |
|---|---|---|---|---|
| **page viewed** | Canonical address | Navigation | Every page navigation, **including opening a project or trip page** | Analytics (none in v1) |
| **entry opened** | Entry ID, containing page | Navigation | **Only** an in-place expansion (a case study or build-log entry) | Analytics (none in v1) |

- Opening a project or trip page sends **page viewed** only, never an extra *entry opened*.
- The core doesn't depend on how analytics works, and removing analytics breaks nothing.
- **In v1 nothing listens** (D-147). Navigation still sends both announcements, so analytics can be added
  later without changing the core.
- **The future Guestbook is a different concern:** it will have its own service boundary and data access,
  planned with its release (D-069). Announcements aren't how it integrates.

## 9. Naming (D-093)
- Lowercase with hyphens, using the docs' vocabulary: `role`, `case-study`, `education`, `project`,
  `build-log-entry`, `trip`, `ticket`, `moment`, `home`, `workbench`, `timeline`, `beyond-work`,
  `whats-next`.
- One word means one thing everywhere. Variants use the names in §6 (`card`, `timeline-row`,
  `teaser-row`, `page`, `collapsed`, `expanded`, `log-item`, `ticket`).
- Each module has **one public face**. Other modules use only what it exposes.

## 10. Guardrails (D-094)
Automated, and both **fail the build** (dependency-cruiser and Playwright, D-146):
- **Dependency check:** fails when a module uses something it isn't allowed to (§3, §5, §7). For example:
  the design system using the app, one section using another, or Behaviours reaching into App state.
- **Content-only check:** publishes sample entries of every existing type and shows them with no code
  changes (NFR-MAINT-01).
- **Component folders (D-155, §16):** dependency rules fail when a stylesheet is imported from outside its
  component's folder or a component folder is entered other than through its `index.ts`, and a test refuses
  Sass imports other than the helpers.
- **Presenters and the registry (D-159):** sections may import presenter folders, the registry, Behaviours and
  Navigation's public face; presenters may import the design system, the contract's published face, `_shared/`,
  `<type>-values.ts` and other presenter folders, and never sections, Behaviours, Navigation, App state, data
  access or the registry; only sections import the registry; Behaviours may import only Navigation's and App
  state's public faces, never presenters or sections; `<type>-values.ts` imports no component; and no import
  cycles in `src/app/`.

## 11. Module cards (D-095)
Each module has a short card next to it. This document keeps the overall map and the ownership tables.

```
Module:        <name>
Purpose:       <one sentence>
Exposes:       <its public face>
May depend on: <modules>
Announcements: <sends / hears, or none>
Owns:          <state or behaviour it is the single owner of>
```

## 12. Adding a new entry type or presentation pattern (D-096)
This is the case where D-044 allows code changes.
1. Contract: the type, its fields and rules
2. Checks
3. Presenter, with its variants
4. A registry row
5. A section placement, if it appears somewhere new
6. New design-system components if needed, shown in the preview sheet
7. A sample entry in the content-only check

## 13. Later-feature slots: named, not built (D-097)
| Feature | Where it connects |
|---|---|
| **Editor dashboard** | A separate part that writes the content store and runs the same pipeline and contract checks. It's not an app module. |
| **Guestbook** | Its own service and data access, plus an optional app module, planned with its release |
| **Films** | An external video reference checked by the pipeline against a provider list (D-152), plus a video component in the design system |

Nothing is created for these in v1.

## 14. Ownership: requirements (one owner each; contributors in brackets)
| Requirement | Owner (contributors) |
|---|---|
| FR-GLB-01 tabs | Frame |
| FR-GLB-02 tidy mode | **App state** (Frame: toggle · Design system: level-0 styles, D-078) |
| FR-GLB-03 résumé link · FR-GLB-04 contact links · FR-GLB-06 footer · FR-GLB-10 console note | Frame |
| FR-GLB-05 lasting addresses | **Navigation** (Pipeline: sitemap) |
| FR-GLB-07 settling | **Behaviours** (App state: played record · Design system: motion) |
| FR-GLB-08 placement from ID | **Design system** (Sections supply context and mess level) |
| FR-GLB-09 404 view | **Frame** (Navigation: unknown address, not-for-indexing) |
| FR-GLB-11 in-app navigation | **Navigation** (Behaviours: page fade) |
| FR-GLB-12 no-script fallback | **Pipeline** (build output) |
| FR-HOME-01 hero · FR-HOME-02 exhibits · FR-HOME-04 teaser · FR-HOME-05 Now receipt | **Home section** (presenters; Pipeline: derived sub-line and teaser) |
| FR-HOME-03 red-pen circle | **Behaviours** (Home: key result · Design system: circle motion) |
| FR-WB-01 shelves | **Workbench section** |
| FR-WB-02 project cards · FR-WB-04 course label | **Project presenter** |
| FR-WB-03 project page · FR-WB-05 featured project and build log | **Project page section** (Workbench: featured placement · Build-log presenter) |
| FR-TL-01 edit list | **Timeline section** (Pipeline: ordering, D-048) |
| FR-TL-02 roles open into case studies in place | **Navigation**: the open-entry state (Case-study presenter: variants · Behaviours: expansion motion) |
| FR-TL-03 case study structure | **Case-study presenter** |
| FR-TL-04 education chapter | **Education presenter** |
| FR-TL-05 skills in context | **Timeline section** (Role and case-study presenters · toolbox derived-view presenter) |
| FR-BW-01 trip cards and pages | **Beyond Work section** (Trip presenter · trip page section) |
| FR-BW-02 ledger and score sheet | **Beyond Work section** (block presenters) |
| FR-BW-03 torn map | **Beyond Work section** (map derived-view presenter) |
| FR-WN-01 tickets · FR-WN-02 closure | **What's Next section** (Ticket presenter) |

## 15. Ownership: approved behaviours

| Behaviour | Owner |
|---|---|
| Page navigation, anchored-entry state, history, metadata, canonical, focus | Navigation |
| Scroll position (save and restore per history step) | Navigation |
| Entry expansion: which entry is open | Navigation |
| Entry expansion: the 250 ms motion | Behaviours |
| Tidy mode state | App state |
| Animation replay: the played record and its interface | App state |
| Animation replay: asking and triggering (via App state's interface) | Behaviours |
| Animation styles and timings | Design system |
| Scrap placement | Design system |
| Data loading and the prefetch policy (D-142) | Data access |
| Analytics counting (later, not in v1: D-147) | Analytics |
| Sending announcements (*page viewed* on page navigation, *entry opened* on in-place expansion only) | Navigation |
| Publishing checks (including photo references), derived content, sitemap, no-script fallback | Pipeline |

## 16. Component folders (D-155)
Every component, in the design system and in the app, lives in its **own folder**:

```
src/app/_frame/tabs/
  Tabs.tsx            the component
  tabs.module.scss    its styles, only if it has any (no empty stylesheets)
  index.ts            its public face: other code imports this, never Tabs.tsx
```

- **A component** is a `.tsx` file that exports a React component. **One folder holds one component**, named in
  kebab case. Components are never grouped, even when they share styles.
- **Non-component modules** (`.ts` files that export functions or data, such as `_data/load.ts` or
  `_shared/format.ts`) stay as plain modules at their area's level.
- **A stylesheet is imported only by its own component.** Shared styling goes through:
  - **tokens:** shared values are CSS custom properties (D-070)
  - **Sass helpers:** a shared style pattern is a mixin in `src/design-system/helpers/`, with patterns only and no
    values (tech/evaluation.md §3)
  - **composition:** a shared visual piece is its own design-system component, rendered through its `index.ts`
- **Enforced** (§10): the dependency rules, and a test that allows only `@use` or `@forward` of the helpers in
  any `*.module.scss`.

**Presenters and the registry (D-159):**
- Presenters live in `src/app/_presenters/`, flat, one folder each. The folder is named
  `<type>-<variant>-presenter` (`project-card-presenter`), `<type>-presenter` when the variant name equals the type
  (`ticket-presenter`), or `<name>-presenter` for a block or derived view (`toolbox-presenter`). The component is
  the folder name in Pascal case. Presenters have no stylesheets.
- Mapping shared by one type's presenters is a plain module, `src/app/_presenters/<type>-values.ts`, that imports no
  component.
- The registry is a plain module, `src/app/_registry/registry.ts`.

