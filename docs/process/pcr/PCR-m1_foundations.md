# PCR-m1_foundations

> **Status:** open · **Orchestrator:** the primary session, in `../mySpace-worktrees/PCR-m1_foundations`
> · **Opened:** 2026-12-13 · **Last updated:** 2026-12-13
>
> **Change notes**
> - 2026-12-13: Opened from `develop` at `807350f` on the owner's go-ahead ("Start Phase C now, I'll do Phase B alongside"). Task map, hot spots and the T1 brief added.

**Goal:** Build M1's foundations from the approved M1 plan (Revision 4 with C1–C10): the project scaffold,
the content contract, external media references, CI workflows, the publishing pipeline, an unstyled site
skeleton and the guardrails. Staging and the baseline merge are M1 Phases D and E, outside this PCR.

**Requirements and decisions:** D-134 to D-152 (stack, static export, prefetch, CI and credentials,
content sources, external media) · D-055 (checks) · D-057 (templates) · D-085 to D-098 (modules and
guardrails) · D-116 to D-121, D-131 (process) · FR-GLB-05, FR-GLB-09, FR-GLB-11, FR-GLB-12 ·
NFR-PERF-01, NFR-PERF-02, NFR-PRIV-03, NFR-MAINT-01, NFR-MAINT-02.

**Acceptance:** the M1 plan's §4.3 list, verified at integration (below).

**Owner's sequencing decision (2026-12-13):** Phase C runs alongside the owner's Phase B setup. Tasks run
locally first; T4's workflows run on GitHub, and staging deploys, only once Phase B is done.

## Tasks
Each task branch's parent is this PCR; Git's branch description records it too (workflow.md §5).

| Branch | Parent | Depends on | Owns files/modules | Acceptance | Status |
|---|---|---|---|---|---|
| `feature/project_scaffold` (T1) | PCR-m1_foundations | — | Root config, `package.json`, `package-lock.json`, `.nvmrc`, `.gitignore`, tool configs, base folders, placeholder `src/app` layout and page | T1 brief | in progress |
| `feature/content_contract` (T2) | PCR-m1_foundations | T1 | `src/contract/` (except media), `templates/`, `fixtures/content/` | M1 plan §4 T2 | not started |
| `feature/ci_workflows` (T4) | PCR-m1_foundations | T1 | `.github/`, `vercel.json`, `scripts/ci/` | M1 plan §4 T4 | not started |
| `feature/media_references` (T3) | PCR-m1_foundations | T1, T2 | `src/contract/media/`, the image component, `fixtures/media/` | M1 plan §4 T3 | not started |
| `feature/pipeline_core` (T5) | PCR-m1_foundations | T2, T3 | `src/pipeline/`, `config/content-phase.json` | M1 plan §4 T5 | not started |
| `feature/site_skeleton` (T6) | PCR-m1_foundations | T2, T3 | `src/app/` (routes, 404, sitemap, navigation skeleton, banner) | M1 plan §4 T6 | not started |
| `feature/guardrails_and_checks` (T7) | PCR-m1_foundations | T4, T5, T6 | `tests/e2e/`, `.dependency-cruiser.cjs`, `lighthouserc`, the static test server, the `suite` wiring | M1 plan §4 T7 | not started |

**Order:** T1 → T2 and T4 in parallel → T3 → T5 and T6 in parallel → T7. Parallel work starts only with
the owner's go-ahead for it (workflow.md §12).

## Shared hot spots
- `package.json` and `package-lock.json` → **T1 only.** T1 installs every agreed M1 dependency up front. A
  later task that needs a package proposes it; it's added on its own, in sequence.
- npm scripts → created by T1; later tasks fill in their own script's entry point, and T7 wires `suite`.
- `src/app/layout.tsx` and `src/app/page.tsx` → placeholders from T1, then owned by T6.
- `src/contract/` → T2; `src/contract/media/` → T3, after T2 is merged.
- `.gitignore` → T1 (later additions proposed in the hand-off).

## Briefs

### T1 · `feature/project_scaffold`
```
Task:           feature/project_scaffold · Parent: PCR-m1_foundations · Role: Development
Goal:           Create the Next.js + TypeScript project skeleton, tool configuration and npm scripts that every later
                M1 task builds on, with all agreed M1 dependencies installed and locked.
Implements:     D-134, D-135 (Next.js static export), D-138 (SCSS Modules), D-139/D-140 (content tools installed),
                D-146 (quality tools), D-149 (Node current LTS, npm, lockfile), D-152 (no media-processing packages),
                M1 plan §4 T1 and §6.
Read:           docs/tech/evaluation.md (§2–§4, §10, §13), docs/architecture/modules.md §3, M1 plan §4 T1 and §6
                (summarised in this brief).
Owns:           package.json, package-lock.json, .nvmrc, .gitignore, tsconfig.json, next.config.ts, eslint.config.mjs,
                .prettierrc.json, .prettierignore, vitest.config.ts, playwright.config.ts, src/app/layout.tsx,
                src/app/page.tsx (placeholders), scripts/not-implemented.mjs, one smoke unit test, and placeholder
                files that create content/, fixtures/, src/contract/, src/pipeline/.
Depends on:     none
Acceptance:     1. Node pinned to the current LTS major in .nvmrc and package.json "engines"; npm with a committed lockfile.
                2. Strict TypeScript (strict: true, noUncheckedIndexedAccess: true); `npm run typecheck` passes.
                3. Next.js App Router under src/app with output: 'export', trailingSlash false, images.unoptimized true;
                   `npm run build` produces out/ with index.html and 404.html.
                4. Scripts exist: dev, build, typecheck, lint, format, format:check, test, e2e, check, publish, verify,
                   suite. check/publish/verify run scripts/not-implemented.mjs, which exits 1 and names the task
                   that will implement it (T5). e2e runs Playwright with --pass-with-no-tests. suite runs
                   lint, format:check, typecheck, test and build, in that order, and fails on the first failure.
                5. ESLint (flat config, eslint-config-next), Prettier, Vitest (one passing smoke test) and Playwright
                   (config only, Chromium project, no browser download) configured.
                6. Linters and Prettier IGNORE docs/, _handoff/, CLAUDE.md and every *.md file: canonical docs must
                   never be reformatted.
                7. Installed exactly: next, react, react-dom, typescript, sass, zod, unified, remark-parse,
                   remark-frontmatter, remark-directive, yaml, vitest, @playwright/test, @axe-core/playwright,
                   @lhci/cli, dependency-cruiser, eslint, eslint-config-next, prettier, plus the @types packages
                   TypeScript needs. NOT installed: vercel, sharp, exifr, any googleapis or google-auth package
                   (sharp may appear only as Next.js's own optional dependency: report it if it does).
                8. .gitignore adds node_modules/, .next/, out/, .vercel/, coverage/, test-results/, playwright-report/,
                   .lighthouseci/, *.tsbuildinfo, next-env.d.ts handling as Next recommends.
                9. `npm run suite` passes from a clean `npm ci`.
Checks:         npm ci, then npm run suite. git status clean after the commit.
Deliverables:   Commits on feature/project_scaffold (imperative messages citing decision IDs, ending with
                "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"), and a hand-off report in the
                collaboration.md §5 format, including the exact versions installed.
Out of bounds:  docs/ and every canonical doc (D-132), CLAUDE.md, _handoff/, files not listed above, any design
                system or real routes (M2/T6), decisions, resolving conflicts (D-133), merging, deleting branches,
                pushing, changing Git config other than this branch, global installs.
Working folder: /Users/parasrawat/dev/projects/mySpace-worktrees/feature-project_scaffold
```

## Hand-off reports and reviews
*(none yet)*

## Proposals
*(none yet)*

## Conflicts
*(none)*

## Integration and verification
*(not started)*
