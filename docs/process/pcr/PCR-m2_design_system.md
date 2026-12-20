# PCR-m2_design_system

> **Status:** closed · **Orchestrator:** the primary session, in `../mySpace-worktrees/PCR-m2_design_system`
> · **Opened:** 2026-12-15 · **Last updated:** 2026-12-20
>
> **Change notes**
> - 2026-12-15: Opened from `develop` at `4f987fd` on the owner's go-ahead ("Yes, start T1"). Task map, hot spots
>   and the T1 brief added.
> - 2026-12-15: T1 hand-off, QA review (merge with fixes), fixes (`66365ac`) and QA re-review (merge) recorded. T1
>   merged (`2be8a78`) on the owner's approval ("Yes, merge T1"); suite passes on the PCR branch; worktree removed,
>   branch kept. Three Sass-scanner hardenings carried into T2.
> - 2026-12-15: Owner's decisions: run tasks in parallel where possible, keeping T4 whole ("Keep T4 whole, run 2
>   now"); the T2 font install is approved ("Approve the install"). The three Sass-scanner hardenings move from T2
>   to a small task of their own, T1b, run alongside T2. T2 and T1b briefs added.
> - 2026-12-15: T1b and T2 hand-offs, QA reviews, fixes and re-reviews recorded. Both merged on the owner's approval
>   ("Yes, merge both"): T1b `2d64dfe`, T2 `d40b398`. The suite passes on the PCR branch; worktrees removed, branches
>   kept.
> - 2026-12-15: Owner's go-ahead to run T3 and T4 in parallel ("Yes, start both"). Briefs and the shared T3/T4
>   contract added.
> - 2026-12-18: T3 and T4 hand-offs, QA reviews, fixes and re-reviews recorded. Both merged on the owner's approval
>   ("Yes, merge both", 2026-12-16): T3 `9c65f04`, T4 `732a388`. The suite passes on the PCR branch. Owner's
>   decisions: a refresh in an already-played tab shows the final state at once (follow-up task T4b); the photo's
>   print border stays.
> - 2026-12-19: T4b hand-off, QA review, fixes and re-review recorded. Merged on the owner's approval ("Yes, merge
>   T4b"): `087c48e`. The suite passes on the PCR branch; worktrees removed, branch kept.
> - 2026-12-20: Owner's go-ahead to run T5 and T6 in parallel ("Yes, start both"). Briefs and shared rules added. T5
>   also owns `src/app/_sections/not-found-view/` in this wave; T6 may edit `not-found.tsx` (metadata),
>   `sitemap.ts` and `_navigation/metadata.ts` for the M1 backlog items.
> - 2026-12-20: T5 and T6 QA reviews: both "merge with fixes". Owner's decisions (2026-12-20): start T5b for the
>   three outside failures T5's QA confirmed ("Yes, start T5b"), including the phone-check change; *page viewed* is
>   also sent on a page's first load; the 404 keeps only Next's own `noindex` (no `nofollow`) and Home's canonical
>   address is the bare origin, matching the sitemap; the heading focused after a page move shows no focus ring.
> - 2026-12-20: T5, T6 and T5b hand-offs, QA reviews, fixes and re-reviews recorded. All three merged on the owner's
>   approval ("Yes, merge all three"): T5b `6cdab0d`, T5 `7827ee3`, T6 `9ecf82e`. The suite passes on the PCR branch;
>   worktrees removed, branches kept.
> - 2026-12-20: Owner's go-ahead to start T7. Brief added.
> - 2026-12-20: T7 hand-off and QA review (merge) recorded. Merged on the owner's approval ("Yes, merge T7"):
>   `021e7f3`. Owner's decision: settle keys stay shared per kind (`project`, `trip`). The suite passes on the PCR
>   branch; all M2 tasks are merged; worktrees removed, branch kept.
> - 2026-12-20: Whole-PCR QA review (merge into develop) recorded. Closed: merged into `develop` (`28c219e`, "Yes,
>   merge into develop"), `develop` pushed ("Yes, push develop"; both GitHub workflows passed), baseline merged into
>   `main` (`ce06c00`, "Yes, merge into main") and pushed ("Yes, push main"). The suite passed on `develop` before the
>   push. The PCR branch and worktree are kept until the owner approves removing them.

**Goal:** Build M2 from the approved M2 plan (Revision 3, 2026-12-15): the tokens, fonts and base styles; the
design-system primitives, scraps and placement; app state, behaviours and motion; the frame; navigation (D-062);
and the five section shells, navigable locally. The entry components are M3 (D-156).

**Requirements and decisions:**
- D-062, D-070 to D-084, D-138, D-142, D-146
- D-155 (component folders), D-156 (the M2/M3 boundary), D-157 (the public-repository commit boundary)
- D-116 to D-121, D-131 (process)
- FR-GLB-01 to FR-GLB-11
- NFR-A11Y-01 to 03, NFR-PERF-01, NFR-PERF-02 (advisory), NFR-COMP-01, NFR-PRIV-01

**Acceptance:** the M2 plan's verification section and each task's brief. Performance checks are unchanged
(plan §6).

## Tasks
Each task branch's parent is this PCR; Git's branch description records it too (workflow.md §5).

| Branch | Parent | Depends on | Owns files/modules | Acceptance | Status |
|---|---|---|---|---|---|
| `feature/component_folders` (T1) | PCR-m2_design_system | — | moves the existing components into D-155 folders (`src/app/_frame`, `_shared`, `_sections`, `_data/HomePrefetch`, `_prose`), updates every import, `.dependency-cruiser.cjs`, the Sass import guard test | T1 brief | **merged** (`2be8a78`) |
| `feature/tokens_and_base` (T2) | PCR-m2_design_system | T1 | `src/design-system/{tokens,helpers,fonts}/`, the global base styles, `layout.tsx` (fonts), the font install | T2 brief | **merged** (`d40b398`) |
| `fix/sass_guard_hardening` (T1b) | PCR-m2_design_system | T1 | `tests/unit/guardrails/sass-imports.test.ts` only | T1b brief | **merged** (`2d64dfe`) |
| `feature/scraps_and_placement` (T3) | PCR-m2_design_system | T2 | `src/design-system/{status-label,chip,red-pen-aside,place-list,photo,scrap-layer,placement}/`, one folder per scrap piece, `src/design-system/helpers/` | T3 brief | **merged** (`9c65f04`) |
| `feature/app_state_and_motion` (T4) | PCR-m2_design_system | T2 | `src/app/_state/`, `src/app/_behaviours/`, one design-system folder per motion component, `layout.tsx` (mounting, pre-paint script), `.dependency-cruiser.cjs` and its test | T4 brief | **merged** (`732a388`) |
| `fix/settled_on_refresh` (T4b) | PCR-m2_design_system | T4 | `src/app/_state/` (the pre-paint script), `src/app/_behaviours/settle-section/` and its helpers, `src/design-system/settling/`, their tests | T4b brief | **merged** (`087c48e`) |
| `feature/frame` (T5) | PCR-m2_design_system | T3, T4 | `src/app/_frame/**`, `src/app/_sections/not-found-view/` | T5 brief | **merged** (`7827ee3`) |
| `feature/navigation` (T6) | PCR-m2_design_system | T4 | `src/app/_navigation/**`, `layout.tsx` (mounting), `not-found.tsx` (metadata), `sitemap.ts` | T6 brief | **merged** (`9ecf82e`) |
| `fix/frame_blockers` (T5b) | PCR-m2_design_system | T4 | `src/pipeline/verify.ts` (and `phone.ts` if needed), `src/app/_state/app-state.ts`, `tests/e2e/prefetch.spec.ts`, their tests | T5b brief | **merged** (`6cdab0d`) |
| `feature/section_shells` (T7) | PCR-m2_design_system | T5, T6 | `src/app/_sections/**`, `tests/e2e/**`, `lighthouserc.cjs`, the 404 output, `_navigation/scroll-steps.ts` (carried items) | T7 brief | **merged** (`021e7f3`) |

**Order:** T1 → T2 and T1b in parallel → T3 and T4 in parallel → T4b → T5 and T6 in parallel, with T5b → T7. Parallel work starts only with the
owner's go-ahead for it (workflow.md §12).

## Shared hot spots
- `package.json` and `package-lock.json` → **T2 only** (the two `@fontsource` packages, with their own approval).
  No other task adds a dependency without a proposal.
- `src/app/layout.tsx` → T2 (fonts), then T4 (mounting and the pre-paint script), then T6 (mounting). Never two
  at once.
- `.dependency-cruiser.cjs` and `tests/unit/guardrails/dependency-rules.test.ts` → T1, then T4 while T3 and T4 run
  (it adds the app-state rule). Other tasks propose rule changes rather than editing them.
- `src/design-system/helpers/` → T2, then T3 while T3 and T4 run.
- Every task follows D-155 (one folder per component; `index.ts` as the public face; a stylesheet only for its own
  component) and D-157 (the public-repository commit boundary).

## Briefs

### T1 · Component folders (brief, 2026-12-15)
**Branch:** `feature/component_folders` from this PCR. **Worktree:** `../mySpace-worktrees/component_folders`.

**Goal:** apply D-155 to the existing code **without changing what renders**:
- every component in its own kebab-case folder
- `index.ts` as each folder's public face
- the rules that enforce it

**Scope:**
1. **Move each component.** A component is a `.tsx` file that exports a React component. Each one gets its own
   folder holding `Name.tsx` and `index.ts`, plus its `name.module.scss` if it has styles (none do yet, apart from
   the existing photo). **One component per folder:**
   - `_shared/links.tsx` becomes `site-link/` and `external-link/`
   - a `.tsx` that exports more than one component is split the same way

   This covers `src/app/_frame/`, `_shared/`, `_sections/`, `_data/HomePrefetch.tsx` and `_prose/RichText.tsx`.
   `src/design-system/photo/` already follows D-155; check it.
2. **Leave non-component `.ts` modules where they are**, as plain modules at their area's level: for example
   `_data/load.ts`, `_data/prefetch.ts`, `_data/index.ts`, `_navigation/metadata.ts`, `_shared/format.ts` and
   `_frame/tab-labels.ts`.
3. **Update every import**, in `src/` and in tests, to go through each folder's `index.ts`.
4. **Keep the existing dependency rules working** after the moves. The section rule and `SERVER_ONLY_FILES` match
   file names today, so update their patterns for the folder layout without weakening them.
5. **Add dependency-cruiser rules:**
   - a `*.module.scss` may be imported only from its own folder
   - from outside a component folder (`src/app/_<area>/<component>/` or `src/design-system/<component>/`), no
     file may import a `.tsx` inside it; it goes through `index.ts`. Tests are exempt only where they test that
     component from inside its own folder.
   - optional, from the M1 backlog: a new top-level module may not import the App, and the App may not reach into
     design-system internals (only a component folder's `index.ts`)
6. **Add a Sass import guard**, a unit test that scans every `src/**/*.module.scss`:
   - `@import` is refused
   - `@use` and `@forward` may only name the design-system helpers (`src/design-system/helpers`, which T2
     creates; today none exist, so the test must pass with no imports and fail on a planted one)
7. **Planted violations:** each new rule, and the guard, gets one, run on a scratch copy and never committed. Each
   must fail. Record which rule caught which.

**Not in scope:** any styling, tokens, fonts, new components, or a change to what renders. No dependency changes.
No edits under `docs/`.

**Acceptance:**
- `npm run suite` is green:
  - lint, format, typecheck
  - the unit tests
  - the guard (dependency-cruiser and the workflow credential guard)
  - publish (0 errors, 0 warnings)
  - e2e and axe: the same counts as before, 191 passed and 1 expected skip
  - weight and Lighthouse
- The built `out/` is unchanged. Compare the HTML of every page before and after, ignoring Next's build hashes.
  Any difference is reported.
- One commit or a few focused commits. A clean tree.

**Hand-off:**
- the commits
- the old-to-new path map
- the rules added and changed, with the planted-violation results
- the suite results and the `out/` comparison
- anything you were unsure about

### T2 · Tokens, fonts and base (brief, 2026-12-15)
**Branch:** `feature/tokens_and_base` from this PCR. **Worktree:** `../mySpace-worktrees/tokens_and_base`.

**Goal:** the design system's foundation, from the approved M2 plan (T2), design-system.md §3–§5, §6.1, §10 and
§11, and the preview sheet (`docs/design/reference/design-system-preview.html`), which wins on visual questions.

**Scope:**
1. **The font install, approved by the owner on 2026-12-15:**
   `npm install --save-exact @fontsource/caveat@5.3.1 @fontsource/instrument-serif@5.3.1`. Nothing else is added.
2. **`src/design-system/tokens/`:** `tokens.scss` holds CSS custom properties:
   - the raw palette and the roles (§3.1, day theme only)
   - the type scale 12 · 14 · 16 · 20 · 24 · 34 · 48
   - the spacing scale 4–96
   - `--max-content: 1120px`
   - the motion tokens (§10)
   - the mess-level table (§6.1)

   Components use roles only (D-070).
3. **`src/design-system/helpers/`:** Sass mixins only, never values:
   - `breakpoint` at 768 px
   - `reduced-motion`
   - `focus-ring(light | dark)`, 2 px with an offset (D-071)
   - `scrap-rotation`

   Make `@use 'helpers'` resolve from any component stylesheet, for example with a Sass load path in
   `next.config.ts`. The T1 Sass guard must accept it unchanged.
4. **`src/design-system/fonts/`:** `fonts.ts` calls `localFont` at module level for two fonts.
   - **Caveat:** 400 and 500, `--font-hand`, `display: 'swap'`, `preload: false`.
   - **Instrument Serif:** 400, `--font-serif`, `display: 'swap'`, `preload: true`.

   Only the Latin, normal-style `.woff2` files, from `node_modules/@fontsource/*/files/`. Confirm their names with
   `ls` and record them; don't guess. Exactly three font files reach `out/_next/static/media/`.
5. **Base styles:**
   - `paper` as the background
   - a minimal reset
   - body text at 16 px in the system sans stack
   - labels at least 12 px in the system mono stack
   - a global `.visually-hidden` utility
6. **`layout.tsx`:** add only the two font variable classes on `<html>` and the import of the global styles. Nothing
   else in it changes.
7. **How the global styles and fonts are reached:** through a design-system folder's `index.ts`, under the
   `app-enters-the-design-system-through-an-index` rule.
   - If a dependency rule or the Sass guard blocks a legitimate global stylesheet, make the smallest change to the
     rule and say why in the hand-off.
   - Never weaken a D-155 rule for components.
8. **Tests:**
   - `tests/unit/design-system/contrast.test.ts`: every allowed pair in §3.3 meets its threshold, using the values
     read from `tokens.scss`. The rows marked "not allowed" are checked to fail.
   - A check that the output holds exactly three font files.
   - An e2e test that no request leaves the site's own origin.

**Not in scope:**
- components, scraps, placement, motion styles, app state, the frame, `_frame` styling
- night mode
- `tests/unit/guardrails/sass-imports.test.ts` (that's T1b's)
- any edit under `docs/`

**Acceptance:**
- `npm run suite` is green. Lighthouse's blocking LCP, CLS and TBT checks are unchanged (plan §6).
- The NFR-PERF-02 Home weight is reported before and after. It's advisory; 1 MB is a target (D-082).
- Axe has no new violations.
- A clean tree, with focused commits.

**Hand-off:**
- the commits
- the font file names
- the token list, set against §3.1
- any rule change, and why
- the suite results and the weight before and after
- anything you were unsure about

### T1b · Sass-guard hardening (brief, 2026-12-15)
**Branch:** `fix/sass_guard_hardening` from this PCR. **Worktree:** `../mySpace-worktrees/sass_guard_hardening`.
**Owns:** `tests/unit/guardrails/sass-imports.test.ts` only.

**Scope:** the three hardenings from T1's re-review:
1. Refuse any `\` (escape) in an `@use` or `@forward` URL, and any at-rule written with an escape, such as `@\75se`.
2. Refuse `composes` and `compose-with` in any letter case.
3. Refuse CSS Modules `@value … from '<file>'` and `:import(`.

Each one gets in-memory tests for a refused case and an allowed case. The real-tree test still passes. No other
file changes, no dependency changes, no edits under `docs/`.

**Acceptance:** `npm run suite` is green. One commit, and a clean tree.

### T3 and T4 · shared contract (2026-12-15)
T3 and T4 run at the same time and meet only through these names. Neither task changes them alone.

| Name | Set by | Read by | Meaning |
|---|---|---|---|
| `data-js` on `<html>` | T4's pre-paint script | CSS | Scripts are running |
| `data-tidy="on"` on `<html>`, absent otherwise | T4 | T3's CSS | Tidy mode is on |
| `data-scrap` on each scrap's outer element | T3 | T4's motion styles | This element may settle |
| `--scrap-index` on the same element (0, 1, 2…) | T3 | T4's motion styles | Its order, for the stagger |

- **Final position is `transform`** (T3: rotation and offset). **Settling animates only the separate `translate`,
  `rotate` and `opacity` properties** (T4), so the two never overwrite each other.
- **Folders:** the plan's grouped `scraps/` and `motion/` folders become one folder per component, as D-155 requires.

### T3 · Primitives, scraps and placement (brief, 2026-12-15)
**Branch:** `feature/scraps_and_placement` from this PCR. **Worktree:** `../mySpace-worktrees/scraps_and_placement`.

**Goal:** the content-agnostic building blocks of design-system.md §6–§9 and §11, matching the preview sheet, which
wins on visual questions. They take plain values only (modules.md §4). No page uses the new ones yet; T5, T7 and M3
compose them.

**Scope:**
1. **Record primitives** (always accessible, kept in tidy mode):
   - status label: "Rough cut" and "Final cut" as text (§8)
   - chip
   - red-pen aside: at least 20 px, AA, read by screen readers, in the body font in tidy mode
   - place list
   - the existing `Photo`: its frame and caption styled, its fixed shape and behaviour unchanged
2. **Scrap pieces** (§7.2), as CSS or small inline SVG, all `aria-hidden`: tape, staple, postmark stamp, sticky-note
   backing, red-pen marks (circle, underline, arrow, strike), highlighter, circled frame, paper and grid texture,
   film-strip edge, doodles. One small repeating paper-grain image, made in the repository (§11, D-080).
3. **`ScrapLayer`:** scraps are always in the markup; CSS hides them in tidy mode. It follows the shared contract.
4. **`placement/`:** a pure `place(seed, context, level)` with a seeded hash (D-083), and
   `mobileLevel(desktopLevel)`, which is `max(1, desktopLevel − 1)`.
   - The caller passes the level already adjusted for mobile. `place()` takes no viewport.
   - The section calls `place()` once per layout. Both results become CSS custom properties, and the 768 px
     breakpoint picks between them. Scraps beyond the mobile count are hidden below 768 px.
   - The level numbers match `tokens.scss`, and a test proves it.
5. **Helpers:** any shared pattern, such as a tidy-mode mixin, goes in `helpers/`, with no design values (D-070).
6. **Tests:**
   - the same inputs give the same placement, and a different context may change it
   - levels 1 and 2 never overlap; `mobileLevel` is never below 1; level 0 gives no scraps
   - every record primitive keeps its text with all scraps removed
   - every scrap is `aria-hidden`

**Not in scope:** animation, app state, the frame, entry components (D-156), `layout.tsx`, `.dependency-cruiser.cjs`,
new dependencies, any edit under `docs/`.

**Visual review:** a temporary preview page in a scratch copy, never committed, shows every piece at 390 and 1366 px, in
normal and tidy mode.

### T4 · App state, behaviours and motion (brief, 2026-12-15)
**Branch:** `feature/app_state_and_motion` from this PCR. **Worktree:** `../mySpace-worktrees/app_state_and_motion`.

**Goal:** tidy-mode state, the played-animation record, the settling and page-fade behaviours and their motion styles
(D-041, D-078, D-079; modules.md §5 and §15).

**Scope:**
1. **App state (`src/app/_state/`)**, with one public face: tidy on or off, *should this animation play?*, *mark it as
   played*.
   - `sessionStorage` keys `myspace:tidy` and `myspace:played`. App state does every write.
   - Every storage call is in `try`/`catch`. On failure, values stay in memory for the page view, the toggle still
     works and no error reaches the visitor.
   - Tidy mode is read through `useSyncExternalStore`, with a server snapshot of "off".
   - It keeps `data-tidy` on `<html>` in step with the state.
2. **The pre-paint script** in `<head>`: sets `data-js` first, outside any storage access, then reads tidy mode in its
   own `try`/`catch`. `suppressHydrationWarning` goes on `<html>` only.
3. **Behaviours (`src/app/_behaviours/`):**
   - settling, with `IntersectionObserver`, once per section per tab
   - the 150 ms page fade, on in-app page navigation only, never on the first load
   - both ask App state through its public face
4. **Motion styles** in the design system, from the motion tokens: settling over `--slow` with `--stagger`, and the page
   fade over `--fast`. Only `translate`, `rotate` and `opacity` animate. Under reduced motion nothing animates, and
   everything is in its final state.
   - Record content is never hidden or delayed, apart from the page fade (§10).
   - If scripts or the observer fail, scraps stay visible in their final state.
5. **`layout.tsx`:** mounting and the script only.
6. **A dependency rule:** App state is entered only through its public face (modules.md §10), with a seeded violation.
7. **Tests:**
   - each storage failure: missing, `SecurityError`, `QuotaExceededError`
   - a throwing `sessionStorage` still leaves `data-js` set
   - a reload with tidy mode on sets `data-tidy` before first paint, with no hydration error in the console
   - reduced motion; no fade on first load; the once-per-tab record
   - without scripts there is no `data-js`

**Not in scope:** the toggle control and the frame (T5), focus, history and announcements (T6), the red-pen circle and
entry expansion (M3, with the components that use them), scraps and placement (T3), `helpers/`, new dependencies, any
edit under `docs/`.

**Both tasks · acceptance:** `npm run suite` is green with the performance thresholds unchanged; axe has no new
violations; the Home weight is reported (advisory); focused commits and a clean tree. Each worktree uses its own test
ports, because the suites run at the same time.

### T4b · Settled on refresh (brief, 2026-12-18)
**Why:** the owner decided on 2026-12-16 that a refresh in a tab where a section has already played shows the final
state at once, as design-system §10 says ("refreshing or revisiting a section in the same tab shows the final
state"). T4 holds the scraps until hydration and then fades them in over 150 ms (`revealed`).

**What done looks like:**
- On a refresh in a tab where a section has played, its scraps are in their final place and fully visible in the
  first paint, with no fade and no movement, and nothing changes when the scripts take over.
- A first visit, a new tab, tidy mode, reduced motion, no scripts, storage that throws, and the slow-hydration cases
  behave exactly as now. The pre-paint script still sets `data-js` first, outside any storage access, and reads
  storage only inside `try`/`catch`; a malformed or hand-edited played record cannot break the page or inject CSS.
- No hydration warning. The server markup stays the same for every visitor.
- If `revealed` is no longer needed, remove it and its styles.
- Browser tests: a refresh in a played tab shows the final state in the first frame (no frame below full opacity);
  a played section below the fold is already in place when scrolled to; the existing settling, pre-paint and
  page-fade tests still pass.

**Owns:** the files in its row. It may not touch `layout.tsx` (T6 owns it in this wave), `_frame/` or `_navigation/`.
If the change needs `layout.tsx`, stop and say so.

### T5 and T6 · shared rules (2026-12-20)
T5 and T6 run at the same time. They meet only through these points, and neither changes them alone.

| Point | Owner | The other task |
|---|---|---|
| `src/app/layout.tsx` | T6 (mounting only) | T5 never edits it. If T5 needs a change there, it stops and says so |
| `Frame.tsx` and everything under `src/app/_frame/` | T5 | T6 never edits it. T6 mounts its pieces in `layout.tsx`, outside or around `<Frame>` |
| The page's `<h1>` | the section views (unchanged) | T6 finds it inside `<main>`; T5 never adds a heading above it in the header |
| `<main id="main_content">` and the skip link | T5 keeps both, with the same id | T6 relies on them |
| `FadeOnNavigation` inside `<main>` | stays where it is | Neither uses `main > *` selectors |
| e2e files | T5: `frame.spec.ts` and new `frame-*.spec.ts`; T6: `navigation.spec.ts`, `metadata.spec.ts`, `routes.spec.ts` and new `navigation-*.spec.ts` | `a11y.spec.ts` and its allowlist are T7's: no new entry, and any new violation is fixed in the component |

**Test ports:** T5 uses 4183/4184, T6 uses 4193/4194 (`MYSPACE_TEST_PORT`, `MYSPACE_LIGHTHOUSE_PORT`). Suites run one at
a time on this machine, under `caffeinate -i`.

**Both tasks · acceptance:** `npm run suite` is green with the performance thresholds unchanged; no new axe violation;
the Home weight is reported (advisory); D-155 folders; focused commits and a clean tree; no new dependency; no edit
under `docs/` (doc changes are proposed in the hand-off).

### T5 · The frame (brief, 2026-12-20)
**Branch:** `feature/frame` from this PCR. **Worktree:** `../mySpace-worktrees/frame`.

**Goal:** the styled frame on every page (FR-GLB-01 to 04, 06, 09, 10; D-084; design-system §3–§5, §9; the prototype
for visual questions), built from the M2 tokens and primitives.

**Scope:**
1. **Header:** the owner's name, the five index-card tabs, the tidy toggle and "Résumé (PDF)".
   - Tab colours come from `--tab-<id>` by tab id, never by position (design-system §3.1 lists them in a different
     order from the tab order). Inactive tabs fade only their background; the label stays full `ink` (D-084).
     The current tab keeps `aria-current="page"` and is also marked visually.
   - The tabs keep `prefetch={false}` (D-142) and work with keyboard and touch; no section is hidden on mobile.
   - "Résumé (PDF)" stays one action, opens in a new tab, and is prominent in tidy mode (FR-GLB-03).
2. **The tidy toggle** (its own folder): one button using `toggleTidy()` and `useTidy()` from `_state/index.ts`; its
   state is announced through `aria-pressed` and its label, with no live-region chatter. It is hidden without scripts
   (`html:not([data-js])`), and its server render is "off", so hydration never mismatches.
3. **A section-header component** (headline and intro) that T7 will place in each section. T5 builds and tests it but
   doesn't wire it into the section views (they are T7's).
4. **Footer:** the contact chips (Chip), the IST clock and the postmark.
   - The clock shows Asia/Kolkata as `HH:MM:SS IST`, 24-hour, updated once a second. It isn't announced repeatedly
     (no live region on it). Its first server render must not cause a hydration mismatch or a layout shift (for
     example a fixed-width slot filled after hydration). It uses no tracking and no network.
   - The postmark uses the PostmarkStamp primitive and is `aria-hidden` unless it carries text a reader needs.
5. **Layout:** the mobile journal layout below 768 px and the desktop layout from 768 px, working from 360 px.
   Side padding at least 16 px below 768 px and 24 px from 768 px; `overflow-x: clip` on the page wrapper;
   `isolation: isolate` on any parent of Texture; `.on-dark` on dark surfaces (the focus ring needs it).
6. **The 404 view, styled:** T5 also owns `src/app/_sections/not-found-view/` in this wave (T7 doesn't start until T5
   is merged; T6 doesn't touch it). Its links to Home and every section stay; its metadata in `not-found.tsx` is T6's.
7. **The console note** (FR-GLB-10): one short message for developers, logged once per page load in the browser,
   with public links only and no personal data beyond them. Never in the server build output.
8. **Banners:** the SAMPLE DATA and PREVIEW banners move inside a landmark, keeping their `data-banner` markers.
9. **Tidy mode:** handwriting falls back to the body font, textures and scraps go, everything stays readable.

**Tests:**
- every page: the five tabs, the current tab, the résumé link, the toggle, the footer, the clock format
- the toggle: pressed state, persistence across in-app navigation, hidden without scripts
- the clock: format and timezone (with a fixed clock), no live region, no hydration warning
- the console note: logged once, public links only
- keyboard only with visible focus; the widths 360, 768 and 1366 px

**Not in scope:** `layout.tsx`, `_navigation/`, `_state/`, `_behaviours/`, the section views other than the 404 view,
focus moves and announcements (T6), new dependencies, `docs/`.

**Visual review:** screenshots of Home, a project page and the 404 at 390 and 1366 px, in normal and tidy mode, saved
under the scratchpad, never committed.

### T6 · Navigation (brief, 2026-12-20)
**Branch:** `feature/navigation` from this PCR. **Worktree:** `../mySpace-worktrees/navigation`.

**Goal:** D-062 and FR-GLB-11 in the Navigation module (modules.md §5, §8, §15), on the App Router (D-137).

**Scope:**
1. **Page navigation** (a tab, a project or trip page, Back/Forward): focus moves to the page's `<h1>` inside
   `<main>` (made focusable with `tabindex="-1"` only while needed, with no visible outline jump); a polite live
   region announces the new page's title; exactly one history step is added; the *page viewed* announcement is sent
   with the canonical address. Nothing listens in v1 (D-147). Never on the first load.
2. **The announcements interface** (modules.md §8): only *page viewed* and *entry opened*, typed, with no generic event
   bus. Removing every listener breaks nothing.
3. **Anchored entries:** `openEntry(id)` / `closeEntry()` change only the fragment, keep the canonical address and add
   no history step, and send *entry opened* (open only). Which entry is open lives in Navigation. M3 builds the
   expanding components; T6 provides the interface and tests it with the harness.
4. **Direct fragment navigation:** opening an address with a fragment shows the page, reveals the target and focuses
   it, without breaking when the target doesn't exist.
5. **Scroll position:** saved per history step and restored on Back and Forward, including across reloads within the
   tab where the browser allows. New page navigations start at the top unless a fragment says otherwise.
6. **From the M1 backlog:** the Home canonical address matches the sitemap's form (trailing slash or not, one form);
   the 404 has exactly one robots meta. T6 may edit `src/app/not-found.tsx` (metadata only), `src/app/sitemap.ts`
   and `_navigation/metadata.ts` for this.
7. **`layout.tsx`:** mounting only. `metadata.ts` and `src/app/_data/` (with its prefetch policy, D-142) stay as they are
   apart from item 6.
8. **Reduced motion and tidy mode** change nothing here; the 150 ms fade stays the Behaviours module's.

**Tests:** focus lands on the `<h1>` after a tab change and on Back/Forward; one announcement per page navigation and
none on first load; history length grows by one per page navigation and not on `openEntry`; a direct fragment is
focused; scroll restores on Back; the canonical and robots fixes; no hydration warning.

**Not in scope:** `_frame/` (T5), `_state/`, `_behaviours/`, section views, the 404 view's styling, expansion motion
(M3), analytics (D-147), new dependencies, `docs/`. A dependency-rule change is proposed, not made.

### T5b · Frame blockers (brief, 2026-12-20)
**Why:** T5's QA confirmed three failures caused by code outside T5's files. None is a frame bug. Each fix is its
own commit with its own tests. Fixes 2 and 3 are needed once the frame is merged; fix 1 also prevents the same
failure from T6 or T7.

**Branch:** `fix/frame_blockers` from this PCR. **Worktree:** `../mySpace-worktrees/frame_blockers`. Ports 4223/4224.

1. **The phone check reads Next's data-file row numbers as a phone number** (`src/pipeline/verify.ts`, and
   `phone.ts` only if needed). In the non-HTML files the verify step scans (`__next*.txt`), a flight-row boundary
   (a newline, literal or escaped, followed by `<hex id>:`) becomes a hard break, so `13:300\n14:true` is no longer
   one digit run.
   - No reviewed exception and no file skipped: every published file is still scanned.
   - Tests: the trailer `13:300\n14:true` passes; a real phone-like number inside a flight row, in a single
     row, still fails; the same in an `.html` file still fails; the existing phone tests all pass unchanged.
2. **Tidy mode is written twice** (`src/app/_state/app-state.ts`): `data-tidy` is written only when its value
   changes. `AttributeTarget` gains what it needs to read the current value. The comment on `syncAttribute` is
   corrected. Unit test: subscribing when the attribute already matches writes nothing. `pre-paint.spec.ts` stays
   as it is.
3. **One extra layout request in the prefetch test** (`tests/e2e/prefetch.spec.ts` only): allow exactly one
   `GET /<one of the four sections>/__next._index.txt` after Home's `load`, without fixing which section. Every
   other expectation stays (nothing on view or hover, no project or trip pages, each route once). No change to
   `next.config.ts`.

**Acceptance:** `npm run suite` green on this branch, and on a scratch merge of this branch with `feature/frame`.
No edit to `_frame/`, `_navigation/`, `layout.tsx` or `docs/`.

### T7 · Section shells and checks (brief, 2026-12-20)
**Branch:** `feature/section_shells` from this PCR. **Worktree:** `../mySpace-worktrees/section_shells`. Ports 4243/4244.

**Goal:** the last M2 task. The five sections and the project and trip pages show their styled header inside the
frame, the M2 browser checks are complete, the accessibility allowlist is cut back, and the 404 is checked by how it
is served (plan T7; M2 exit: "the five empty sections navigable locally").

**Owns in this wave:** `src/app/_sections/**`, `tests/e2e/**`, `lighthouserc.cjs`, the 404 output, and for the
carried-forward items `src/app/_navigation/scroll-steps.ts` (and its tests). Not `_frame/`, `_state/`, `_behaviours/`,
`layout.tsx`, the pipeline, `package.json`, `docs/`. If something there must change, stop and say so.

**Scope:**
1. **Section shells:** each section view, and the project and trip pages, renders `SectionHeader` (from
   `_frame/section-header`) for its headline and intro, so the page has one `<h1>` there. The M1 skeleton content stays
   inside, unstyled apart from what it already has, until M3. Each section is wrapped in `SettleSection` with its own
   key (one per section or page part, matching `PLAYED_KEY_PATTERN`). No entry components (D-156), no new scraps
   beyond what a shell needs. Confirm no hydration or head warning with `SettleSection` on real pages.
2. **Browser tests** for what M2 adds across pages, where not already covered: tidy mode on every section (scraps
   hidden, record content kept, handwriting replaced); reduced motion (nothing animates, final state shown); navigation
   between every section (focus on the `<h1>`, one announcement); the clock format. Reuse T4–T6 tests; don't duplicate.
3. **Accessibility allowlist (axe):** remove the `target-size` and `region` entries in `tests/e2e/a11y.spec.ts`. Any
   violation that then appears is fixed in the component it belongs to; if that component is outside T7's files, stop
   and report it. No new allowlist entry. axe runs in normal and tidy mode, at 390 and 1366 px.
4. **The 404, judged by how it is served:** record what the export writes and how `/404`, `/_not-found` and unknown
   paths are served by the local test server. Change something only where the behaviour is wrong. Required: unknown
   paths return a real 404 with the 404 view; `/404` and `/_not-found` are never indexable and never in the sitemap;
   `404.html` stays. Tests assert the status codes and headers actually served. Vercel is checked again at M5.
5. **Carried forward:**
   - `prefetch.spec.ts`: the layout-data allowance becomes **exactly one** request, now the frame is merged.
   - `scroll-steps.ts`: the fragment-`popstate` window is consumed on first use and shortened to about 50 ms; the
     `isFragmentLink` comment says it covers `#…` hrefs only. Keep every T6 scroll test passing.
   - Split `frame-footer.spec.ts`'s every-page clock test per page if it flakes under load.
   - The temp folders e2e tests leave behind (M1 backlog): clean them up after each test.

**Acceptance:** `npm run suite` green with the performance thresholds unchanged; no axe allowlist entries left for
`target-size` or `region`; D-155 folders; focused commits; clean tree; no new dependency.

**Visual review:** screenshots of every section, a project page, a trip page and the 404 at 360, 768 and 1366 px, in
normal and tidy mode, in the scratchpad, never committed.

## Hand-off reports and reviews

### T1 · hand-off (2026-12-15)
- **Commits:** `78399a4` (the moves, rules and Sass guard), then `66365ac` (fixes after the QA review), on `32a22ee`.
- **Moves:** every component is in its own kebab-case folder with an `index.ts`.
  - `_shared/links.tsx` became `site-link/` and `external-link/`.
  - `_shared/Facts.tsx` became `project-facts/` and `trip-facts/`.
  - Each section moved to `_sections/<name>-view/`.
  - `HomePrefetch` moved to `_data/home-prefetch/`, and `RichText` to `_prose/rich-text/`.
  - Non-component `.ts` modules stayed where they were. `design-system/photo/` already complied.
- **Dependency rules (`guard:modules` now cruises `src tests`):**
  - Added:
    - `stylesheets-imported-only-from-their-own-folder`
    - `stylesheets-imported-only-by-a-component`
    - `component-folders-are-entered-through-index`
    - `component-folders-are-not-entered-from-another-folder`
    - `only-sections-and-routes-import-sections`
    - `new-top-level-modules-do-not-import-the-app`
    - `app-enters-the-design-system-through-an-index`
  - Changed: `sections-do-not-import-each-other`, for the folder layout, without weakening it.
- **New tests:**
  - `tests/unit/guardrails/component-folders.test.ts`, the layout check: one component per folder, the kebab-case
    name, `index.ts`, and stylesheet names.
  - `tests/unit/guardrails/sass-imports.test.ts`: `@import` is refused, and `@use`/`@forward` may name only the
    helpers.
    - It scans `.module.{scss,sass,css}` and refuses `composes … from`.
    - Sass built-ins such as `sass:math` are refused in component stylesheets, as D-155 says. Helpers may use them.
- **Suite:** exit 0; 40 files, 960 unit tests; guard 228 modules; publish 0/0; e2e 191 passed with 1 expected skip;
  weight and Lighthouse pass.
- **Output:** the HTML and flight files are identical to `32a22ee` once build IDs and module IDs are normalised.

### T1 · QA review (2026-12-15)
- **Verdict:** recommend merge with fixes. Nothing was blocking; the output was identical and no test was weakened.
- **Should-fix:**
  1. The Sass guard accepted `helpers/../…`.
  2. `tests/` wasn't cruised.
  3. A `$1` backreference broke with regex characters such as `[id]`.
- **Notes:**
  - One component per folder wasn't enforced.
  - A section could be reached through a re-export.
  - The scanner mishandled comment markers inside strings, and missed `composes … from`.
  - Sass built-ins are refused (consistent with D-155).
  - The design-system entry rule is strict (T2 exposes global styles through an `index.ts`).
- **Orchestrator decision (implementation level):** fix 1–3 and the notes on enforcement and the scanner in T1,
  then re-review. Keep the built-in refusal and the strict entry rule.

### T1 · fixes and QA re-review (2026-12-15)
- **Fix:** `66365ac`, covering all six items. The entry rule was split in two, and the layout test and the
  sections rule were added. 960 tests.
- **Re-review (fresh reviewer):** recommend merge with fixes.
  - All six fixes were verified, with evasion attempts for each. No gap in the dependency rules.
  - The output is identical to `32a22ee`. No assertion was removed.
- **Carried into T2's brief:** three hardenings of the Sass scanner.
  1. Refuse escapes in `@use`/`@forward` URLs and `@\…` at-rules.
  2. Match `composes` and `compose-with` without regard to case.
  3. Refuse `@value … from` and `:import(`.
- **Doc proposals, for later:**
  - modules.md doesn't yet say that only route files import sections.
  - modules.md §10 describes the stylesheet rule more loosely than it is now enforced.

### T1b · Sass-guard hardening: hand-off and reviews (2026-12-15)
- **Commits:** `efe8cbf`, `309e814`, `6d1c0a2`, `eae1731`, `b6559d8`, all in
  `tests/unit/guardrails/sass-imports.test.ts` only.
- **Result:** two layers.
  - **Text layer:** reads the source. It tracks strings, comments, `url()` and open brackets, and refuses `@import`,
    non-helper `@use`/`@forward`, escapes, `composes`/`compose-with … from <file>`, `@value … from` and `:import`.
  - **Compile layer:** compiles each `.scss`/`.sass` with the repository's Sass and the same load path as
    `next.config.ts`. Every file Sass loads must be inside `src/design-system/helpers/`. The compiled CSS then goes
    through the text layer.
  - Covers every stylesheet under `src`, module and global, except the helpers.
- **QA, three rounds:**
  - **First review:** recommend merge with fixes. A second `from` in `composes` was missed, and `@IMPORT` in
    capitals passed.
  - **Re-review:** recommend merge with fixes. `from"…"` without a space, bracketed `.sass` values and Sass-computed
    values got through. The orchestrator asked for the compile layer, which closes the whole class rather than one
    spelling at a time, and extended the guard to global stylesheets after T2's review.
  - **Final re-check of `b6559d8`:** recommend merge. Fuzzing against the real Sass and CSS-modules loaders found
    0 evasions in 1,708 loader-importing inputs. An earlier fuzz round found one, the escaped quote outside a
    string, which `b6559d8` fixes.
- **Counts:** 1,040 unit tests on the branch.

### T2 · Tokens, fonts and base: hand-off and reviews (2026-12-15)
- **Commits:** `44614a9`, `f000618`, `1325aaf`, `691ea48`; fixes `e7e5521`, `bf87345`, `db37625`, `38be16d`.
- **Delivered:**
  - **Fonts** (the approved install, exact 5.3.1): `caveat-latin-400-normal.woff2`, `caveat-latin-500-normal.woff2`
    and `instrument-serif-latin-400-normal.woff2`.
    - Served from the site itself; three files in the output.
    - Instrument Serif is preloaded, with a Times New Roman-sized fallback.
  - **Tokens:** the §3.1 roles over a raw palette, the type and spacing scales, `--max-content`, the motion tokens
    and the mess levels.
  - **Helpers:** `breakpoint`, `reduced-motion`, `focus-ring(light | dark)`, `scrap-rotation`, reached by
    `@use 'helpers'` through a Sass load path in `next.config.ts`.
  - **Base styles:** the reset, the paper background, 16 px body text, the global focus ring (light on dark
    surfaces, D-071), `.label` and `.visually-hidden`.
  - **Rules:** `global-stylesheets-only-from-the-global-indexes` and `global-stylesheets-only-from-their-own-folder`.
  - **Tests:** every §3.3 pair, the mess levels against the preview sheet, exactly three `.woff2` files, and no
    request outside the site's origin.
- **QA:** the first review recommended merge with fixes:
  - global stylesheets bypassed D-155
  - the Sass `if()` deprecation
  - four small points

  All were fixed, and the re-review of `38be16d` recommends merge, with nits only.
- **Visual review:** Home at 390 and 1366 px sent to the owner. Headlines still use the system font until T5 applies
  `--font-serif`.
- **Home weight (advisory, NFR-PERF-02):** 152.6 kB before, 176.7 kB after. Nothing uses the preloaded serif yet.
- **Carried forward:**
  - T3 and T5 set the `.on-dark` class, or `focus-ring(dark)`, on film and drawer surfaces.
  - T3's placement code reads the mess levels from the tokens or mirrors them, and tests that they match.
- **Doc proposals, for later:**
  - design-system §3.1: the roles `on-film`, `on-film-muted`, `on-drawer`, `on-graveyard` and `epitaph`; the tab
    role names `tab-beyond-work` and `tab-whats-next`; the new raw colour names
  - design-system §10: the 60 ms stagger
  - modules.md §10 and §16: only route files import sections; only `tokens/` and `base/` load global stylesheets

### T3 · Primitives, scraps and placement: hand-off and reviews (2026-12-16)
- **Commits:** `85c0f78`, `538f309`, `3d2ff1f`, `33474e0`; fixes `af23d37`, `55d71ed`, `14600ae`, `526988e`, `21429bc`,
  `b6764e0`, `f85875e`, `088753c`.
- **Delivered:**
  - **Record primitives:** `StatusLabel`, `Chip`, `RedPenAside`, `PlaceList` (with `role="list"`), and `Photo` now
    framed as a print, with a handwritten caption (system sans in tidy mode).
  - **Scrap pieces**, one folder each, all `aria-hidden` and removed in tidy mode: tape, staple, postmark stamp,
    sticky note, red-pen mark (circle, underline, arrow, strike), circled frame, film edge, doodle, texture (paper
    grain from one 356-byte inline SVG, and the grid). `Highlighter` wraps real words, so it is the one piece that
    is not hidden from screen readers.
  - **`ScrapLayer`:** draws a record's scraps from the desktop and mobile placements as custom properties; the
    768 px breakpoint picks between them, and scraps past the mobile count are hidden below it.
  - **`placement/`:** the pure `place(seed, context, level)` (FNV-1a and mulberry32, no clock or viewport),
    `mobileLevel`, `placementStyle`, `reach`, `maxReach`, `minGap`, `LEVELS`, `MIN_GAP`, `REFERENCE_ITEM`,
    `PULL_UP_MIN` and `PULL_UP_MAX`.
  - **Helpers:** `tidy` and `record-placement`.
- **Declared differences from the preview sheet:**
  - Red-pen marks and doodles are CSS masks, not inline SVG: SVG path numbers look like phone numbers to the publish
    check (D-010). The masks keep the sheet's view boxes, stretch to their box, and keep an even 2 px stroke.
  - The red-pen circle is for short phrases: it starts touching the end letters at about 150 px of text.
  - The postmark ring is 72 px with 12 px text (sheet: 62 px, 10 px), because the type scale stops at 12 px.
  - The photo frame (print border) is not on the sheet. **The owner chose to keep it (2026-12-16).**
- **QA:** the first review of `af23d37` recommended merge with fixes: the chip focus ring was blue on film and drawer
  (fails D-071); the stretched mark strokes; the side room scraps need; the no-overlap limit for items larger than
  360×240; tests that missed ten mutations; list semantics in WebKit. All were fixed. The re-review of `b6764e0`
  recommends merge; its two nits were fixed in `f85875e` and `088753c`.
- **Primary-session checks:** read the source for anything suspicious after the agents' cut-off (none); checked the
  level-2 tape over the postmark against the sheet (the sheet draws it the same way); found the letterboxed circle,
  fixed in `af23d37`.
- **Visual review:** the scratch preview page at 390 and 1366 px, normal and tidy, sent to the owner.
- **Full suite on `088753c`:** exit 0 in 193 s; 46 files, 1,384 unit tests; no dependency violations (291 modules);
  publish 0/0; e2e 202 passed with 1 expected skip; weight 2 passed; Lighthouse passes. Home 176.8 kB (advisory).
- **Carried forward:**
  - **T5:** at least 16 px of side padding below 768 px and 24 px from 768 px up, and `overflow-x: clip` on the page
    wrapper, so scraps never cause sideways scrolling. A `Texture` needs a parent with `isolation: isolate`. Dark
    surfaces carry `.on-dark`.
  - **M3:** sections with items larger than 360×240 at level 2 leave `minGap(size, level)` between them. The
    circle's 900 ms draw (FR-HOME-03) uses a registered custom property on a conic-gradient mask, as QA
    prototyped; this needs a stated exception to "scraps animate only position, rotation and opacity".
- **Doc proposals, for later:**
  - design-system §6.1: the no-overlap guarantee covers items up to 360×240; `minGap()` for larger ones; the side
    room scraps need.
  - design-system §3.2 or §3.3: a red stroke may cross the highlighter (4.36:1, not a text pair); the postmark at
    0.85 opacity (4.27:1 on paper) as a row, or a change of opacity.
  - design-system §7: marks and doodles are CSS masks, and why; the photo's print border (owner, 2026-12-16).
  - design-system §10: the circle's draw as the declared exception to the motion rule.

### T4 · App state, behaviours and motion: hand-off and reviews (2026-12-16)
- **Commits:** `28a7ffa`, `226af57`, `a46c127`, `b5ad219`; fixes `732a753`, `18b775f`, `704db12`, `f56b5e4`.
- **Delivered:**
  - **App state** (`src/app/_state/`, entered only through `index.ts`): `useTidy`, `isTidy`, `setTidy`,
    `toggleTidy`, `shouldPlay`, `useShouldPlay`, `markPlayed`, `PRE_PAINT_SCRIPT`. Keys `myspace:tidy` and
    `myspace:played` in `sessionStorage`; every storage call wrapped, with values kept in memory when storage is
    missing or throws. A throwing listener cannot stop the others.
  - **The pre-paint script** in `<head>`: `data-js` first, outside any storage access; the tidy read in its own
    `try`/`catch`. `suppressHydrationWarning` on `<html>` only.
  - **Behaviours:** `SettleSection` (settles a section once per tab when any part of it reaches the screen; not in
    tidy mode or under reduced motion) and `FadeOnNavigation` (150 ms, page navigation only).
  - **Design system:** `Settling` (states `pending`, `waiting`, `play`, `revealed`, `done`, with a 3 s stylesheet
    safety timer) and `PageFade`. Only `translate`, `rotate` and `opacity` animate. The start pose matches the
    sheet: 14 px up and unturned.
  - **Rule:** `app-state-is-entered-only-through-its-public-face`, with three seeded violations.
  - **Tests:** unit tests for App state, the behaviours and the script; browser tests for the pre-paint script, the
    page fade and settling, served by a fixture harness under `tests/e2e/harness/`, since no page has scraps yet.
- **QA:** the first review of `b5ad219` recommended merge with fixes: a short section at the end of a page never
  settled; hydration slower than the 3 s timer made scraps appear, vanish and settle; the start pose differed from
  the sheet; small nits. All were fixed. The primary session then found that the start turn always came out as zero
  (the variable was read on the wrong element), fixed in `f56b5e4` with a test. The re-review of `f56b5e4`
  recommends merge; it notes two brief flickers when hydration lands within a frame of the 3 s timer, not worth
  fixing.
- **Owner's decision (2026-12-16):** a refresh in a tab where a section has already played shows the final state at
  once, as design-system §10 says, instead of T4's 150 ms fade. This is follow-up task T4b.
- **Visual review:** settling frames (start, middle, end) at 390 and 1366 px, sent to the owner.
- **Full suite on `f56b5e4`:** exit 0 in 199 s; 44 files, 1,293 unit tests; no dependency violations (272 modules);
  publish 0/0; e2e 227 passed with 1 expected skip; weight 2 passed; Lighthouse passes. Home 178.4 kB (advisory).
- **Carried forward:**
  - **T5:** the tidy toggle calls `toggleTidy()`, reads `useTidy()` for `aria-pressed`, and announces the state
    itself; it never touches storage or `data-tidy`.
  - **T6:** `FadeOnNavigation` wraps the page inside `<main>` and never moves focus; avoid `main > *` selectors.
  - **T7 and M3:** wrap each page, or each part of a long page, in `<SettleSection sectionKey="…">`; add a browser
    test on the real Home once it has scraps.
- **Doc proposals, for later:**
  - design-system §10: every load holds scraps until the scripts take over, with a 3 s safety timer; a section
    whose scraps the timer already showed counts as played; the start pose.
  - modules.md §10: the new App-state rule; "`_state` depends on nothing" is a convention, not enforced.
  - tech/evaluation.md: the inline pre-paint script needs a hash or nonce if a Content Security Policy is added.

### T4b · Settled on refresh: hand-off and reviews (2026-12-19)
- **Commits:** `a4ceb64`, `5b89dc3`, `75aff6d`; fixes `d08bc6b`.
- **Delivered:**
  - **The pre-paint script** also reads `myspace:played`, inside its own `try`/`catch` and its own function scope
    (no globals). It keeps only keys matching `PLAYED_KEY_PATTERN` (`settle:` and 1 to 40 letters, digits, `_` or
    `-`), the newest 32, from a record of at most 4,096 characters, and adds one `<style>` with
    `[data-settle-key="<key>"] [data-scrap]{animation:none!important}` per key. `data-js` is still set first,
    outside any storage access.
  - **`Settling`** renders `data-settle-key`; the `revealed` state, its keyframes and the `fromServer` input of
    `settleState` are removed. After hydration a played section is `done`.
  - **`SettleSection`** throws during render for a key the script could not use, so a bad key fails the build.
  - **Tests:** unit tests for valid, invalid, hostile, duplicate, over-cap and oversize records, storage that throws
    and leaked globals; browser tests that sample every frame from the first parser mutation on a refresh in a played
    tab, below the fold, with slow hydration, and with hand-edited records.
- **QA:** the first review of `75aff6d` recommended merge with fixes: a bad section key failed silently; the cap kept
  the oldest keys; the hostile-keys browser test never reached the key check; the script leaked seven globals. All
  were fixed. The re-review of `d08bc6b` recommends merge, with wording nits only. QA found no way for a hand-edited
  record to inject CSS, markup or script, throw past the `try`/`catch`, or stop `data-js` or tidy mode.
- **Full suite on `d08bc6b`:** exit 0 in 199 s; 49 files, 1,450 unit tests; no dependency violations (325 modules);
  publish 0/0; e2e 235 passed with 1 expected skip; weight 2 passed; Lighthouse passes. Home 180.3 kB (advisory).
- **Carried forward:**
  - **T7 and M3:** one `sectionKey` per section or page part, never per entry; letters, digits, `_` and `-` only,
    40 characters at most. Confirm there's no head warning once a real page uses `SettleSection`.
  - The T4 entry's `revealed` state is superseded by T4b.
- **Doc proposals, for later:**
  - design-system §10 already says what T4b does; a short note on how (the pre-paint script reads the played record)
    and the key rule.
  - modules.md: the App state and Settling cards; `data-settle-key` as the contract between them.
  - tech/evaluation.md: if a Content Security Policy is added, the inline script needs a hash, and the per-visitor
    `<style>` needs `style-src-elem 'unsafe-inline'` or a switch to `adoptedStyleSheets`.

### T5 · The frame: hand-off and reviews (2026-12-20)
**Commits:** `38e3cbe`, `88df9e6`, `fb899c6`; QA fixes `92200b8`, `8dd5143`. Merged as `7827ee3` on the owner's approval
("Yes, merge all three").

**Hand-off (summary):**
- `src/app/_frame/`: `site-header`, `tabs`, `resume-link`, `tidy-toggle`, `section-header`, `site-footer`, `clock`
  (with `format-ist.ts` and `start-ticking.ts`), `contact-links` (now Chip links), `console-note`, `banners`
  (inside `<section aria-label="Build notice">`), `frame` (page wrapper: `overflow-x: clip`, `isolation: isolate`,
  side padding 16/24 px, `--max-content`).
- Tabs take `--tab-<id>` by id; inactive tabs fade only their background (60% over `paper`, D-084); the current tab has
  `aria-current="page"`, bold, underlined; at least 44 px tall; `prefetch={false}` kept.
- The tidy toggle uses `useTidy()`/`toggleTidy()`; name "Tidy mode", state in `aria-pressed`; on/off words chosen by CSS
  from `data-tidy` (no flash on a tidy refresh); hidden without scripts (`data-script-only`).
- The clock: `HH:MM:SS IST`, `hourCycle: 'h23'`, ticks on whole seconds; placeholder `--:--:-- IST` on the server and
  first client render, `aria-hidden` until the real time; fixed-width slot; no live region.
- The console note: once per load, GitHub and LinkedIn from site data only, never in server output.
- The 404 view: `SectionHeader` plus a taped note with the five links in their tab colours.
- `SectionHeader` is built and tested but not wired into the section views (T7).
- Outside its own files: `tests/e2e/no-script.spec.ts` hides `data-script-only` parts in the scripted reading;
  `tests/unit/app/pages.test.tsx` frame assertions updated for the new markup.
- Home weight 214 kB (advisory; base 209 kB in the same measurement), mostly the two fonts now used in the header and
  headlines.

**QA review (`fb899c6`): merge with fixes.** Confirmed the three outside failures (phone check on `__next._index.txt`,
the double `data-tidy` write, the extra layout-data request) → T5b. Own findings: the tab test missed an `opacity: .6`
mutation (should-fix); the clock placeholder readable by assistive technology (nit); postmark text truncated with
"Sample City" (sample-data effect; check the real place fits before M4); hard-coded sizes with no token (44/40/48 px,
radii).
**Re-review (`92200b8`): merge with fixes.** The fade comparison was vacuous (`color(srgb …)` against `rgb(…)`).
**Second re-review (`8dd5143`): merge.** The fade test now fails at 100%, 0% and 50% and with `opacity: .6`. One
footer spec timed out once under heavy machine load and passed on re-runs; split it per page if it flakes.

### T6 · Navigation: hand-off and reviews (2026-12-20)
**Commits:** `5d36dcd`, `aaa0ce1`, `f71358b`; QA fixes and owner decisions `c214a99`, `d0bd4d1`, `8d71896`, `174f733`.
Merged as `9ecf82e` on the owner's approval ("Yes, merge all three"). `aaa0ce1` does not build alone (its harness page
needs `page-changes.ts` from `f71358b`); kept as is, history not rewritten.

**Hand-off (summary):**
- `src/app/_navigation/`: `page-navigation/` (mounted in `layout.tsx` after `<Frame>`), `announcements.ts`,
  `announcer.ts`, `entries.ts`, `focus.ts`, `page-changes.ts`, `scroll-steps.ts`, `canonical-address.ts`; `index.ts`
  is client-only (`useOpenEntry`), `metadata.ts` stays outside it.
- Page navigation: focus to the fragment target or the `<h1>` in `#main_content` (temporary `tabindex="-1"`, no ring);
  one polite `role="status"` region announcing the new title (emptied, then filled next frame); Next's assertive
  `next-route-announcer` hidden for the page's lifetime; Next's `Link` adds the one history step.
- *page viewed*: on first load (owner decision) and every page navigation, only when the page's own canonical link
  equals the derived address (the 404 sends nothing); on navigation it waits up to 500 ms for the router to write the
  link. *entry opened*: once per real `openEntry`. Typed, two announcements only; nothing listens in v1.
- Anchored entries: the fragment is the state; `openEntry`/`closeEntry` use `history.replaceState` (no step, request,
  fade, scroll or focus move).
- Scroll: a step id in `history.state.myspaceStep`; positions in memory and `sessionStorage['myspace:scroll']`
  (newest 64, strict parse); `scrollRestoration = 'manual'`; restored on Back/Forward with up to 30 frames of retry;
  a pending Back's note is path-checked on arrival and cleared only by a link to its own page; a 150 ms window ignores
  the `popstate` a `#link` click fires during a pending Back; new pages start at the top.
- Canonical: Home is the bare origin (Next forces it), other pages have no trailing slash, the sitemap matches. The 404
  has only Next's own `noindex` (`robots: null`).

**QA review (`f71358b`): merge with fixes.** A stale Back note leaked a scroll position onto the next page (reproduced
with a delayed payload); an unfocusable fragment target lost focus; the announcer watched only once; a repeated
message not re-announced; owner decisions listed.
**Re-review (`d0bd4d1`): merge with fixes.** The 404 sent *page viewed* with the visitor's typed path; link clearing
fired on non-navigating clicks; the delayed-Back test pinned neither mechanism alone.
**Third re-review (`174f733`): merge.** Mutations each fail their own test. Non-blocking, carried to T7: consume the
fragment-`popstate` window on first use and shorten it to about 50 ms; the `isFragmentLink` comment should say it
covers `#…` hrefs only.

### T5b · Frame blockers: hand-off and reviews (2026-12-20)
**Commits:** `084b2e7`, `4ca3880`, `3d65f4a`; QA fixes `d19d377`, `7c8ec06`. Merged as `6cdab0d` on the owner's
approval ("Yes, merge all three").

**Hand-off (summary):**
1. **Phone check** (`src/pipeline/verify.ts`; `phone.ts` unchanged): the as-written reading strips styles and comments
   first, then breaks Next's flight data at validated row boundaries only (`breakFlightRows`: a row is
   `<0..8 hex>:` + non-space; plain rows end at a real newline and must be complete JSON; text rows `T<hexlen>,` are
   skipped by their UTF-8 byte length; the next row must be complete before a break; anything unfamiliar stops
   breaking and is read as written), then removes asset addresses. `.txt`: only files that start with a row, only
   real newlines. `.html`: only inside `self.__next_f.push([1,"…"])` chunks, re-encoded with Next's escapes. No file
   skipped, no exception added.
2. **App state:** `data-tidy` written only when its value changes; `AttributeTarget.getAttribute` added.
3. **Prefetch test:** allows at most one `GET /<section>/__next._index.txt` after Home's `load`; every other
   expectation unchanged; no `next.config.ts` change.

**QA review (`3d65f4a`): merge with fixes.** The first rule (any newline + `hex:`) opened 13 leaks the base catches.
**Re-review (`d19d377`): merge with fixes.** Re-encoding made `<!--`/`<style` in chunk text live for the strip (3 leaks);
a break was added before the next row was validated (fail-open on a wrong declared length).
**Third re-review (`7c8ec06`): merge.** A 40-row leak table and a 24-row adversarial table match the base except the two
intended clean cases (the row-id trailer; two separate rows); the real frame build publishes with 0 errors.

**Carried forward:**
- To T7: in `prefetch.spec.ts`, "at most one" layout-data request becomes "exactly one" now the frame is merged.
- Gaps the base check already had (not caused by T5b), for a separate follow-up proposal: a number split by `<br>`; a
  number inside an HTML comment; a number split across two push chunks. Rendered text is still covered by the visible
  reading. Also: a trailer in a continuation chunk would give a false positive (fail-closed).

**Doc proposals (T5, T6, T5b; none made):** modules.md §5 (the frame's folders; Navigation also owns the live region,
hiding Next's announcer, `myspace:scroll` and the canonical form; `_navigation/index.ts` is client-only) and §8
(*page viewed* on first load and only for a page with its own canonical address; `listenToAnnouncements`); a decision
or overview note on the canonical form; design-system §3.1 (tab roles keyed by id); content-model §7 or the
`verify.ts` header (the flight-row rule); D-142 or tech/evaluation.md (the extra layout-data request; Next's
2,048-byte `prefetchInlining` threshold); tech/evaluation.md (Next behaviours to re-check on upgrade:
`next-route-announcer`, the patched `replaceState`); the storage inventory (`myspace:scroll`).

### T7 · Section shells and checks: hand-off and review (2026-12-20)
**Commits:** `24bf7d8`, `2919f38`, `75239f1`, `085482d`, `6f06437`, `5cbce86`, `3fd0141`. Merged as `021e7f3` on the
owner's approval ("Yes, merge T7"). The agent was interrupted once by a usage limit and resumed with its work intact.

**Hand-off (summary):**
- Every section view and the project and trip views render `SectionHeader` (one `<h1>`) inside `SettleSection`, with
  keys `home`, `workbench`, `timeline`, `beyond-work`, `whats-next`, `project` and `trip`. The 404 view already used
  `SectionHeader` and has no scraps, so it isn't wrapped. Project and trip pages have no intro (the contract has
  none). The M1 skeleton content stays inside until M3. Outside the brief's list: `tests/unit/app/pages.test.tsx`.
- The axe allowlist is gone (`violations` must equal `[]`); axe runs on every page and the 404, normal and tidy, at 390
  and 1366 px. No violation appeared.
- The 404 as served (no change needed): unknown paths return 404 with the 404 view and the site headers; `/404` and
  `/_not-found` return 200 with one `noindex`, no canonical, and aren't in the sitemap; `.html` and trailing-slash
  forms redirect with 308. `not-found-serving.spec.ts` asserts statuses, headers and bytes. Vercel re-checked at M5.
- `section-shells.spec.ts`: the styled header, one settle wrapper and its key on every page; tidy mode on every page;
  reduced motion (nothing animates, nothing recorded as played); a walk through all five sections in both modes.
- Carried items done: exactly one layout-data request in `prefetch.spec.ts`; the fragment-`popstate` window used once
  and 50 ms, with unit tests; the clock test split per page.
- Home 237.8 kB under the weight test (advisory).

**QA review (`3fd0141`): merge.** Mutations bite: dropping `SettleSection` from a view, a seeded `target-size` and
landmark violation, a test server answering 200 for unknown paths. Nits (carried to M3): the `pages.test.tsx` regex
hard-codes the markup shape; run axe after `hydrated(page)` once pages have scraps; the tidy-mode résumé link is a
filled, larger button (intended: FR-GLB-03 "prominent in tidy mode").

**Owner decision (2026-12-20):** settle keys stay shared per kind (`project`, `trip`), matching D-079's "once per
section per tab" and the rule that keys follow a section, never an entry.

**Found outside T7, for a follow-up proposal:** the `src/pipeline` unit tests leave about 240 `myspace-*` temp folders
per run (`check`, `build`, `verify`, `cli`); the e2e tests leave none.

**Doc proposals (none made):** design-system §10 and modules.md §7 (one settle key per section; `project` and `trip`
shared; M3 may key parts of long pages); the a11y allowlist removal and tidy-mode audits; how the 404 is served, to
re-check on Vercel at M5; optionally an `X-Robots-Tag: noindex` header for `/404` and `/_not-found` at M5.

## Integration and verification
- **After T1 (2026-12-15):** merge commit `2be8a78`. Clean `npm ci` and `npm run suite` on the PCR branch: exit 0 in
  199 s; 40 files, 960 unit tests; no dependency violations (228 modules); the workflow guard passes; publish 0/0;
  e2e 191 passed with 1 expected skip; weight 2 passed; Lighthouse passes. Working tree clean.
- **After T1b and T2 (2026-12-15):** merge commits `2d64dfe` and `d40b398`. Clean `npm ci` and `npm run suite` on the
  PCR branch: exit 0 in 201 s; 41 files, 1,247 unit tests, with the Sass guard now checking T2's real stylesheets; no
  dependency violations (238 modules); the workflow guard passes; publish 0/0; e2e 202 passed with 1 expected skip;
  weight 2 passed; Lighthouse passes. Working tree clean.
- **After T3 and T4 (2026-12-18):** merge commits `9c65f04` and `732a388`. Clean `npm ci` and `npm run suite` on the
  PCR branch: exit 0 in 198 s; 49 files, 1,430 unit tests; no dependency violations (325 modules); the workflow guard
  passes; publish 0/0; e2e 227 passed with 1 expected skip; weight 2 passed; Lighthouse passes. Home 178.6 kB
  (advisory). Working tree clean before this record was updated.
- **After T4b (2026-12-19):** merge commit `087c48e`. Clean `npm ci` and `npm run suite` on the PCR branch: exit 0 in 210 s;
  49 files, 1,450 unit tests; no dependency violations; the workflow guard passes; publish 0/0; e2e 235 passed with 1
  expected skip; weight 2 passed; Lighthouse passes. Home 180.3 kB (advisory). Working tree clean before this record
  was updated.
- **After T5b, T5 and T6 (2026-12-20):** merge commits `6cdab0d`, `7827ee3` and `9ecf82e`, with no conflicts. Clean
  `npm ci` and `npm run suite` on the PCR branch: exit 0 in 227 s; 52 files, 1,501 unit tests; no dependency violations
  (375 modules); the workflow guard passes; publish and verify 0/0; e2e 331 passed with 1 expected skip; weight 2
  passed; Lighthouse passes. Home 234.5 kB (advisory, against the 1 MB target). Task and review worktrees removed,
  branches kept. Working tree clean before this record was updated.
- **After T7 (2026-12-20):** merge commit `021e7f3`. Clean `npm ci` and `npm run suite` on the PCR branch: exit 0 in
  232 s; 52 files, 1,514 unit tests; no dependency violations (377 modules); the workflow guard passes; publish and
  verify 0/0; e2e 410 passed with 1 expected skip; weight 2 passed; Lighthouse passes on all 9 pages. Home 237.8 kB
  (advisory). All M2 tasks are merged. Task and review worktrees removed, branches kept.
- **Whole-PCR QA review (2026-12-20, `f3896fd`, base `4f987fd`): merge into develop.** 230 files, 85 commits, 10 merges.
  The suite exits 0 (1,514 unit tests; e2e 410 passed, 1 expected skip; Lighthouse on all 9 pages; axe with no
  allowlist). Every M2 exit item is delivered, apart from the baseline merge into `main`, which follows the `develop`
  merge. Integration checked: focus during the page fade, settling with navigation and Back, tidy mode across
  navigation, the pre-paint script with shared keys, the live region, hydration and the clock, the no-script fallback.
  Privacy scan (D-157): no real phone number, no email other than the published résumé Gmail (already in the
  prototype), no secrets, no network calls or analytics in the app; sample data is synthetic. No contradiction with a
  Confirmed decision or approved spec. Nits only: sections import `_frame/section-header` (and Home
  `_frame/contact-links`, the 404 view `_frame/tab-labels.ts`), which modules.md §5 and §7 don't describe (owner
  decides: record it, or move the section header to `_shared/`); production console output is limited to the
  console note and App state's listener-error report; M1 skeleton layout (large Home photo, touching photo frames on
  phones) is M3's; the design-system scrap components have no real-page user yet and are tested through the harness
  until M3.
