# PCR-m2_design_system

> **Status:** open · **Orchestrator:** the primary session, in `../mySpace-worktrees/PCR-m2_design_system`
> · **Opened:** 2026-12-15 · **Last updated:** 2026-12-15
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
| `feature/scraps_and_placement` (T3) | PCR-m2_design_system | T2 | `src/design-system/{status-label,chip,red-pen-aside,place-list,photo,scraps,scrap-layer,placement}/` | plan T3 | pending |
| `feature/app_state_and_motion` (T4) | PCR-m2_design_system | T2 | `src/app/_state/`, `src/app/_behaviours/`, `src/design-system/motion/`, `layout.tsx` (mounting, pre-paint script) | plan T4 | pending |
| `feature/frame` (T5) | PCR-m2_design_system | T3, T4 | `src/app/_frame/**` | plan T5 | pending |
| `feature/navigation` (T6) | PCR-m2_design_system | T4 | `src/app/_navigation/**`, `layout.tsx` (mounting) | plan T6 | pending |
| `feature/section_shells` (T7) | PCR-m2_design_system | T5, T6 | `src/app/_sections/**` (headers), `tests/e2e/**`, `lighthouserc.cjs`, the 404 output | plan T7 | pending |

**Order:** T1 → T2 and T1b in parallel → T3 and T4 in parallel → T5 and T6 in parallel → T7. Parallel work starts only with the
owner's go-ahead for it (workflow.md §12).

## Shared hot spots
- `package.json` and `package-lock.json` → **T2 only** (the two `@fontsource` packages, with their own approval).
  No other task adds a dependency without a proposal.
- `src/app/layout.tsx` → T2 (fonts), then T4 (mounting and the pre-paint script), then T6 (mounting). Never two
  at once.
- `.dependency-cruiser.cjs` → T1. Later tasks propose rule changes rather than editing it.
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

## Integration and verification
- **After T1 (2026-12-15):** merge commit `2be8a78`. Clean `npm ci` and `npm run suite` on the PCR branch: exit 0 in
  199 s; 40 files, 960 unit tests; no dependency violations (228 modules); the workflow guard passes; publish 0/0;
  e2e 191 passed with 1 expected skip; weight 2 passed; Lighthouse passes. Working tree clean.
- **After T1b and T2 (2026-12-15):** merge commits `2d64dfe` and `d40b398`. Clean `npm ci` and `npm run suite` on the
  PCR branch: exit 0 in 201 s; 41 files, 1,247 unit tests, with the Sass guard now checking T2's real stylesheets; no
  dependency violations (238 modules); the workflow guard passes; publish 0/0; e2e 202 passed with 1 expected skip;
  weight 2 passed; Lighthouse passes. Working tree clean.
