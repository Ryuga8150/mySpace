# PCR-m1_foundations

> **Status:** open · **Orchestrator:** the primary session, in `../mySpace-worktrees/PCR-m1_foundations`
> · **Opened:** 2026-12-13 · **Last updated:** 2026-12-13
>
> **Change notes**
> - 2026-12-13: Opened from `develop` at `807350f` on the owner's go-ahead ("Start Phase C now, I'll do Phase B alongside"). Task map, hot spots and the T1 brief added.
> - 2026-12-13: T2 and T4 briefs added; they run in parallel (owner's go-ahead). Photo-schema handover T2 → T3 and the T4/T5 interface recorded.
> - 2026-12-13: T1 hand-offs, QA review (changes needed), fixes and QA re-review (recommend merge) recorded.
> - 2026-12-14: PCR merged into `develop` (`172457f`, `--no-ff`) on the owner's approval ("Yes, merge into develop"). Clean `npm ci` and the full suite on `develop`: exit 0 in 194 s, 893 unit tests, guard, publish, e2e and Lighthouse pass. `develop` not pushed (Phase D). PCR branch and worktree kept.
> - 2026-12-14: Owner confirmed the GitHub setup (private, branch auto-delete off, Actions on with read-only permissions) and approved the first push ("yes push it"). `PCR-m1_foundations` pushed to `origin` at `126de24`.
> - 2026-12-14: `checks.yml` passed on GitHub for `126de24` (run 49217364342, push event): job 6 min 32 s, of which the full suite 5 min 48 s on `ubuntu-24.04`. Owner made the repository public so the run could be read without signing in; recorded under owner decisions; the owner confirmed D-153.
> - 2026-12-14: T8 merged (`47be88f`) on the owner's approval ("Yes, merge T8"); suite passes; worktree removed, branch kept. The PCR is ready to push once the owner's GitHub setup is done.
> - 2026-12-14: Whole-PCR review recorded; plan §4.2 step 4 waived and T8 (CI hardening) started on the owner's decisions.
> - 2026-12-13: T7 merged (`675b1ad`) on the owner's approval ("Yes, merge T7"); suite passes; worktree removed, branch kept. All tasks merged.
> - 2026-12-13: T5 and T6 merged (`f4267f2`, `18cc60c`) on the owner's approval ("Yes, merge both"); suite passes with the real app; worktrees removed, branches kept.
> - 2026-12-13: T3 merged (`befd285`). Owner's go-ahead to run T5 and T6 in parallel; T5a (published data shape and Node-runnable contract) added first as the shared piece (D-119); T5a brief added.
> - 2026-12-13: T2 and T4 hand-offs, reviews, fixes and re-reviews recorded; owner's T4 defaults and T2 authoring decisions recorded; T4 merged (`56632cf`) and T2 merged (`01cd500`); suite passes on the PCR branch; T2 and T4 worktrees removed, branches kept. T3 brief added and T3 started.
> - 2026-12-13: T1 merged into the PCR (owner approved, keeping TypeScript 6.0.3 and ESLint 9.39.5); suite passes on the PCR branch; T1 worktree removed, branch kept. Task and QA agents now run on Sonnet at high effort (owner's instruction).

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
| `feature/project_scaffold` (T1) | PCR-m1_foundations | — | Root config, `package.json`, `package-lock.json`, `.nvmrc`, `.gitignore`, tool configs, base folders, placeholder `src/app` layout and page | T1 brief | **merged** (`3828c41`) |
| `feature/content_contract` (T2) | PCR-m1_foundations | T1 | `src/contract/` (including the initial `src/contract/media/photo.ts`), `templates/`, `fixtures/content/` | T2 brief | **merged** (`01cd500`) |
| `feature/ci_workflows` (T4) | PCR-m1_foundations | T1 | `.github/`, `vercel.json`, `scripts/ci/`, `tests/unit/ci/` | T4 brief | **merged** (`56632cf`) |
| `feature/media_references` (T3) | PCR-m1_foundations | T1, T2 | `src/contract/media/`, the image component (`src/design-system/photo/`), `fixtures/media/` | T3 brief | **merged** (`befd285`) |
| `feature/published_data` (T5a) | PCR-m1_foundations | T2, T3 | `src/contract/published/`, `fixtures/published/`, `tsconfig.json` (two flags), relative import specifiers in `src/contract/` and `src/design-system/`, the `.generated/` line in `.gitignore` | T5a brief | **merged** (`de82e02`) |
| `feature/pipeline_core` (T5) | PCR-m1_foundations | T5a | `src/pipeline/`, `config/content-phase.json`, the `check`/`publish`/`verify`/`suite` script entries, `scripts/not-implemented.mjs`, T5-rule fixtures | T5 brief | **merged** (`f4267f2`) |
| `feature/site_skeleton` (T6) | PCR-m1_foundations | T5a | `src/app/` (routes, data access, 404, sitemap, tabs, prefetch trigger, banners), `tests/unit/app/` | T6 brief | **merged** (`18cc60c`) |
| `feature/guardrails_and_checks` (T7) | PCR-m1_foundations | T4, T5, T6 | `tests/e2e/`, `tests/perf/`, `.dependency-cruiser.cjs`, `lighthouserc.*`, `playwright.config.ts`, the static test server (`scripts/test-server/`), the `suite`/`e2e`/guard script entries, the browser-install step in `checks.yml` | T7 brief | **merged** (`675b1ad`) |
| `feature/ci_hardening` (T8) | PCR-m1_foundations | T7 | the `next build` environment in `src/pipeline/build.ts`; `scripts/ci/check-workflow-credentials.mjs`; `.github/workflows/content-build.yml` (deploy step only); `.prettierignore`; the sample origin in `src/pipeline/run.test.ts` and `source.test.ts`; their tests | T8 brief | **merged** (`47be88f`) |

**Order:** T1 → T2 and T4 in parallel → T3 → T5a → T5 and T6 in parallel (owner's go-ahead, 2026-12-13) → T7.
T5a is the shared piece T5 and T6 both build on, done first as a small task of its own (workflow.md §13.2, D-119). Parallel work starts only with
the owner's go-ahead for it (workflow.md §12).

## Shared hot spots
- `package.json` and `package-lock.json` → **T1 only.** T1 installs every agreed M1 dependency up front. A
  later task that needs a package proposes it; it's added on its own, in sequence.
- npm scripts → created by T1; later tasks fill in their own script's entry point, and T7 wires `suite`.
- `src/app/layout.tsx` and `src/app/page.tsx` → placeholders from T1, then owned by T6.
- `src/contract/` → T2. T2 creates the photo-reference shape in `src/contract/media/photo.ts` (fields and
  the alt-text rule); after T2 is merged, `src/contract/media/` passes to T3, which adds the URL rules.
- The interface between T4 and T5: the build job runs `npm run publish`, which T5 implements as
  check → resolve → build → verify for the source `resolveSource()` picks from the CI context. T4 passes no
  source flags. On `develop`, a missing `out/` fails the job; on `main` in `pre-content`, publish builds
  nothing and nothing is uploaded.
- `.gitignore` → T1 (later additions proposed in the hand-off); T5a adds the `.generated/` line.
- **The published data shape** (the Contract's "published data shape", modules.md §3) → **T5a**, before T5 and
  T6. T5 produces data of that shape; T6's data access reads it. Neither changes it; a needed change is
  proposed in the hand-off.
- **The file interface between T5 and T6:** the pipeline writes the resolved public data to
  `.generated/public/site.json` and the preview data to `.generated/preview/site.json` (both git-ignored), then
  runs `next build`. The app's data access reads the public file by default; the pipeline points it at the
  preview file only for a local preview build. Each page carries only its own slice (D-142, evaluation.md §5).
- **Running TypeScript in the pipeline:** Node 26 runs `.ts` files directly (type stripping), with no runner
  package. T5a makes the contract runnable that way (relative imports with `.ts` extensions,
  `allowImportingTsExtensions` and `erasableSyntaxOnly` in `tsconfig.json`), so T5's CLI is plain
  `node src/pipeline/cli.ts`.
- **Build-time data file:** the app's data access reads the file named by `MYSPACE_DATA_FILE`, defaulting to
  `.generated/public/site.json`, and fails with a clear message if it's missing. The pipeline sets it for
  preview builds and refuses a pre-set value in CI (D-151). T6 builds against
  `fixtures/published/sample-site.json` through that variable until T5 is merged.
- **Merge order T5 → T6:** T5 points `suite` at the pipeline (`publish` instead of a bare `next build`), so the
  PCR suite keeps passing whichever app is in place. T6 merges after T5.
- **Sitemap:** generated at build time by `src/app/sitemap.ts` from the published data's canonical pages
  (T6). It's still produced inside the pipeline's build stage, so it stays a pipeline output (D-059).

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

### T2 · `feature/content_contract`
```
Task:           feature/content_contract · Parent: PCR-m1_foundations · Role: Development
Goal:           Define the content contract in code: Zod schemas for every entry type and block, the Markdown
                parser, the rule catalogue for the D-055 checks, copy-ready templates and synthetic fixtures.
Implements:     D-044, D-047–D-055, D-057, D-139, D-140, D-152 (photo-reference shape), NFR-MAINT-01/02;
                docs/product/content-model.md §1–§7 and §9.
Read:           docs/product/content-model.md (all), docs/architecture/modules.md §3 and the Contract parts,
                docs/tech/evaluation.md §4, D-139/D-140/D-152 in docs/decisions.md, workflow.md §16.2 (sample IDs).
Owns:           src/contract/** (including src/contract/media/photo.ts, which passes to T3 after merge),
                templates/**, fixtures/content/**, and tests next to the code (src/contract/**/*.test.ts).
Depends on:     T1 (merged)
Acceptance:     1. Zod schemas for the shared structure (ID, title, summary, dates with their precision, track,
                   publish state, temp markers, tags, skills, collections) and for all 8 entry types and all 11
                   blocks exactly as content-model.md §4 defines them; "not used" fields rejected.
                2. Photo-reference shape in src/contract/media/photo.ts: url (non-empty string), alt (required
                   unless decorative: true), decorative, optional caption. URL syntax/HTTPS/sharing-page rules are
                   NOT in T2 (T3 adds them).
                3. Markdown parsing with unified + remark-parse + remark-frontmatter + remark-directive into a
                   syntax tree; front matter parsed with yaml; contract parsing/validation of prose headings and
                   `:::` blocks runs on the tree. No regular expressions to validate blocks.
                4. A rule catalogue covering EVERY rule in content-model.md §7: stable rule ID, severity
                   (error | warning) exactly as §7 says, stage (schema | cross-entry | output) and owner task
                   (T2 schema rules, T3 media URL rules, T5 cross-entry and output rules). Schema-stage rules are
                   enforced by the Zod schemas now.
                5. JSON Schema export of the structural contract using Zod's own conversion, configured to FAIL
                   on anything it can't represent (D-140); a test proves it fails on an unrepresentable feature.
                6. Copy-ready templates for every entry type and block checklist (content-model.md §9.1, §9.2)
                   in templates/, plus templates/README.md explaining how to add an entry (mirrors §9.3).
                   Templates must parse and validate as drafts.
                7. Synthetic fixtures in fixtures/content/: one valid published sample of every entry type and
                   block, and one fixture per content-level §7 rule (schema and cross-entry stages; not the
                   T3 media-URL rules, not output-stage rules), each labelled with the rule ID it triggers.
                   Every fixture ID starts with "sample-". No real personal data, no real names beyond "Sample",
                   no email addresses. The phone-number fixture uses an obviously fictitious number and is
                   marked synthetic.
                8. Unit tests: every valid sample passes; every schema-stage rule fixture fails with its rule
                   ID; the catalogue matches §7 (count and severities).
                9. `npm run suite` passes; no change to package.json or package-lock.json (propose any needed
                   package or script in the hand-off instead).
Checks:         npm run suite (clean npm ci first). git status clean after the commit.
Deliverables:   Commits on feature/content_contract (imperative, citing IDs, ending with the Co-Authored-By line),
                and a hand-off report (collaboration.md §5 format).
Out of bounds:  docs/ and every canonical doc (D-132), CLAUDE.md, _handoff/, package.json, package-lock.json,
                src/app/, src/pipeline/, .github/, any other file not listed, decisions, resolving contradictions
                (report them), merging, deleting branches, pushing.
Working folder: /Users/parasrawat/dev/projects/mySpace-worktrees/feature-content_contract
```

### T3 · `feature/media_references`
```
Task:           feature/media_references · Parent: PCR-m1_foundations · Role: Development
Goal:           Check external photo references (URL syntax, HTTPS only, no sharing-page links) and provide the
                one image component every photo slot renders through. mySpace never fetches, downloads or
                processes media (D-152).
Implements:     D-152, D-080 (fixed photo slots), D-135 (static export), NFR-PRIV-03 (AUTO part with T5),
                content-model.md §4 "Every photo", §7 Media errors, §8; evaluation.md §9 (rendering, lazy/eager).
Read:           docs/product/content-model.md §4 (Every photo, site settings, hero), §7, §8;
                docs/tech/evaluation.md §9 and §5 (images stay lazy, never prefetched); D-080, D-135, D-152 in
                docs/decisions.md; docs/architecture/modules.md §3–§4 (Design system takes plain values);
                docs/design/design-system.md (photo slots); src/contract/media/* and src/contract/rules/catalogue.ts
                (T2's photo shape, alt-text rule and the three T3 rules).
Owns:           src/contract/media/** (extend; keep the public API T2 exports), src/design-system/photo/**
                (new), fixtures/media/** (new), tests next to the code. You may add the three T3 rule fixtures
                under fixtures/content/rules/MEDIA-URL-SYNTAX/, MEDIA-URL-HTTPS/, MEDIA-SHARING-PAGE/ and update
                src/contract/test-support/ and the fixtures test only as needed to register them.
Depends on:     T1, T2 (merged)
Acceptance:     1. MEDIA-URL-SYNTAX, MEDIA-URL-HTTPS and MEDIA-SHARING-PAGE (catalogue owner T3) enforced by
                   extending photoUrlSchema / the photo-holding records, with those exact rule IDs. They apply to
                   PUBLISHED photos, judged the same way as SAFE-ALT-TEXT (§7 says "published photo URL"):
                   published entries, each build-log entry by its own state, every block. Same approach as
                   altTextWhenPublished(); every photo-holding field covered, and diagram.url too.
                2. Syntax: parsed with the WHATWG URL parser; must be absolute, with a host; no credentials
                   (user:pass@) in the URL. HTTPS: only https: passes (http:, javascript:, data:, file:,
                   blob:, protocol-relative, relative paths all fail with MEDIA-URL-HTTPS or -SYNTAX, clearly).
                3. Sharing pages: pattern check only, no network call, no allow-list. At least Google Drive file
                   and open pages (drive.google.com/file/d/…, /open?id=…), docs.google.com, Google Photos share
                   and album links (photos.google.com/share…, photos.app.goo.gl/…), Dropbox pages
                   (www.dropbox.com/s/…, /scl/fi/… without raw=1/dl=1), OneDrive (1drv.ms, onedrive.live.com),
                   iCloud shared albums (www.icloud.com/sharedalbum…). Error message asks for a direct image
                   address. Patterns kept in one small, documented list.
                4. Rule fixtures under fixtures/content/rules/<RULE-ID>/ (sample- IDs, SYNTHETIC label, only
                   example.com or the patterns above), each triggering exactly its rule; a draft entry with a bad
                   URL passes (published-only). Catalogue still 28 = 22 errors + 6 warnings.
                5. Image component in src/design-system/photo/ (e.g. Photo.tsx): takes plain values only
                   (url, alt, decorative, caption?, priority?, slot shape via className/aspect ratio), never an
                   entry and never imports src/contract (modules.md: Design system depends on tokens only).
                   Renders a plain <img> (no next/image, no loader, no srcset invention) inside a fixed-shape
                   slot: CSS aspect-ratio + object-fit: cover (SCSS Module, unstyled otherwise; M2 styles it).
                   alt="" and aria-hidden-free decorative handling when decorative; loading="lazy" and
                   decoding="async" by default; priority (hero) gives loading="eager" and fetchPriority="high".
                   Optional caption in <figure>/<figcaption>. Defence in depth: if the url isn't https:, render
                   the empty slot (with alt text available to assistive tech) instead of an <img>. No width or
                   height fields added to content (C9). Works with static export and without scripts.
                6. Component tests (Vitest; render to static markup with react-dom/server — no new packages):
                   lazy vs eager, decorative alt, caption, non-https refused, no network access in tests.
                7. fixtures/media/: a short README and deterministic example URLs on a reserved test domain
                   (example.com / *.example) for T6/T7 to use; no real hosts contacted anywhere.
                8. No sharp, exifr, Google or other media packages; no fetch/download code; no change to
                   package.json, package-lock.json or next.config.ts.
                9. `npm run suite` passes from a clean `npm ci`.
Checks:         npm run suite (clean npm ci first). git status clean after the commit.
Deliverables:   Commits on feature/media_references (imperative, citing IDs, ending with the Co-Authored-By line),
                and a hand-off report (collaboration.md §5 format).
Out of bounds:  docs/ and every canonical doc (D-132), CLAUDE.md, _handoff/, package.json, package-lock.json,
                next.config.ts, src/app/, src/pipeline/, .github/, scripts/, other src/contract/ folders except
                the minimal registration noted under Owns, decisions, resolving contradictions (report them),
                merging, deleting branches, pushing.
Working folder: /Users/parasrawat/dev/projects/mySpace-worktrees/feature-media_references
```

### T5a · `feature/published_data`
```
Task:           feature/published_data · Parent: PCR-m1_foundations · Role: Development
Goal:           Two small shared foundations for T5 and T6, done first so they can run in parallel: the
                published data shape (what the pipeline outputs and the app reads), and a contract that Node 26
                can run directly as TypeScript.
Implements:     modules.md §3 (Contract owns the published data shape), overview.md §3–§6, content-model.md
                §4.1 (address mapping), §4.4 (blocks), §5 (derived content), §6 (drafts never in public data);
                D-053, D-059, D-060, D-064, D-136, D-142, D-149, D-151 (SAMPLE DATA banner flag), D-152.
Read:           docs/architecture/overview.md §3–§6, docs/architecture/modules.md §3, §5, §6, docs/product/
                content-model.md §4–§6, docs/tech/evaluation.md §5, workflow.md §16.2, the PCR record's
                "Shared hot spots", src/contract/** (T2/T3 code), fixtures/content/valid/**.
Owns:           src/contract/published/** (new), fixtures/published/** (new), tsconfig.json (only the two flags
                below), the relative import specifiers in src/contract/** and src/design-system/** (mechanical
                edit only), .gitignore (one `.generated/` line), and tests next to the code.
Depends on:     T2, T3 (merged)
Acceptance:     1. src/contract/published/: a Zod schema and inferred types for the resolved PUBLIC data, as one
                   JSON document: site-level values (from site settings: owner name, title, description, résumé
                   link, preview image, home location; NOT the reviewed number exceptions, which are internal),
                   section page metadata (from the Section pages block, canonical addresses per §4.1/overview §6),
                   and one data slice per page: home, workbench, timeline, beyond-work, whats-next, each project
                   page and each trip page, carrying the resolved entries and blocks that page shows and the
                   derived values content-model §5 lists (Timeline, toolbox, map places, hero sub-line,
                   exhibits, teaser), with anchors (fragment IDs) for anchored entries. Plus a top-level
                   `build` object: { mode: 'public' | 'preview', sampleData: boolean, phase } for the banner.
                2. Drafts and temp values are structurally impossible in the PUBLIC schema: no `state`, no `temp`
                   fields; references resolved to the data they point to (or to {id, title, href}), never raw IDs
                   that need content lookup. A separate PREVIEW schema (or a mode-dependent variant) may carry
                   drafts and temp values, flagged, for the local preview only.
                3. JSON-serialisable only (no Date objects, Maps, functions); dates kept as the contract's text
                   with precision. Photos keep the contract's photo shape (url, alt, decorative, caption).
                4. fixtures/published/sample-site.json: a hand-written example of the PUBLIC document that a
                   resolve of fixtures/content/valid/ would plausibly produce (sample- IDs, example.com URLs,
                   sampleData: true), validated by a test. T6 develops against it; T5 will test that its real
                   output validates against the same schema. No real personal data, no emails.
                5. Node 26 can run the contract directly: every relative import in src/contract/** and
                   src/design-system/** gets its explicit extension (.ts / .tsx); tsconfig.json gains
                   "allowImportingTsExtensions": true and "erasableSyntaxOnly": true (no other tsconfig change);
                   fix any non-erasable syntax if the flag finds some. A test (or a small script run by a test)
                   proves `node` can import src/contract/index.ts and validate a fixture file WITHOUT any runner
                   package (e.g. spawn `node --input-type=module -e "import('./src/contract/index.ts')..."`).
                6. .gitignore gains `.generated/`.
                7. No behaviour change to existing contract rules: all existing tests pass unchanged except import
                   paths; catalogue still 28 = 22 + 6.
                8. No change to package.json, package-lock.json or next.config.ts; no new packages.
                9. `npm run suite` passes from a clean `npm ci`.
Checks:         npm run suite (clean npm ci first). git status clean after the commit.
Deliverables:   Commits on feature/published_data (imperative, citing IDs, ending with the Co-Authored-By line),
                and a hand-off report (collaboration.md §5 format) that summarises the shape for T5 and T6.
Out of bounds:  docs/ (D-132), CLAUDE.md, _handoff/, package.json, package-lock.json, next.config.ts, src/app/,
                src/pipeline/, .github/, scripts/, any change to contract rules or behaviour, decisions,
                resolving contradictions (report them), merging, deleting branches, pushing.
Working folder: /Users/parasrawat/dev/projects/mySpace-worktrees/feature-published_data
```

### T5 · `feature/pipeline_core`
```
Task:           feature/pipeline_core · Parent: PCR-m1_foundations · Role: Development
Goal:           The publish pipeline: check → resolve → build → verify, with resolveSource() and the content
                phase (D-151), producing the public site in out/ and a separate local preview.
Implements:     D-055 (all checks), D-053, D-059, D-060, D-064, D-067, D-135, D-142, D-151, D-152; content-model
                §5–§7; overview.md §3–§4; workflow.md §16; NFR-MAINT-02, NFR-PRIV-03 (AUTO part); the M1 plan §4 T5,
                §4.1 and §4.3; the T4/T5 interface in "Shared hot spots".
Read:           the PCR record ("Shared hot spots", the T4 and T5a hand-offs), docs/architecture/overview.md,
                modules.md §3, docs/product/content-model.md §3–§8, docs/process/workflow.md §16, docs/tech/
                evaluation.md §4–§5, §7, D-055/D-064/D-067/D-151 in docs/decisions.md, src/contract/** (rules
                catalogue, validateContentFile, published shape), .github/workflows/content-build.yml,
                scripts/ci/build-output.mjs.
Owns:           src/pipeline/** (new), config/content-phase.json (new, value "pre-content"), config/site.json (new), the "check",
                "publish", "verify" and "suite" entries in package.json scripts (nothing else in package.json),
                scripts/not-implemented.mjs (delete once unused), fixtures/content/rules/** folders of T5-owned
                rules (add or adjust fixtures), src/contract/test-support/** and src/contract/fixtures.test.ts only
                to register T5 rules, a .gitignore line for the preview output folder, tests next to the code.
Depends on:     T5a (merged)
Acceptance:     1. CLI run directly by Node 26 (`node src/pipeline/cli.ts <check|publish|verify> [--preview]
                   [--content]`), no runner package. `npm run check` = check only; `npm run publish` = check →
                   resolve → build → verify; `npm run verify` = verify an existing out/.
                2a. config/site.json { "origin": "https://example.com" } (a placeholder until the owner chooses the
                   domain) feeds the published build.origin; release mode fails while the origin is a
                   placeholder (example.com / reserved test domains).
                2. resolveSource() + config/content-phase.json exactly per workflow.md §16.2: contexts local,
                   checks, develop, main, release, from GitHub's env (GITHUB_ACTIONS, GITHUB_EVENT_NAME,
                   GITHUB_REF, GITHUB_WORKFLOW_REF / GITHUB_JOB); in CI any source flag or override variable
                   (including a pre-set MYSPACE_DATA_FILE) fails. A manual (workflow_dispatch) run on another
                   branch is treated like develop in pre-content (fixtures, banner, out/ built; T4's job condition
                   keeps it from deploying). main in pre-content: exit 0, builds nothing, writes no out/. Release
                   mode (main or release in phase content): refuses any file under fixtures/, fails on fixture
                   (sample-) IDs or the banner marker in output, fails in pre-content. Unit tests for every row.
                3. Check: runs validateContentFile on every file plus the 9 cross-entry rules (T5-owned in the
                   catalogue), keeping errors and warnings separate. Errors block (non-zero exit, no public
                   output); warnings are reported and publishing continues. The phone-number check
                   (SAFE-PHONE-LIKE) covers published text and link destinations (including tel:), with the
                   reviewed exceptions from site settings. WARN-LINK-UNREACHABLE never contacts the network in CI
                   (report it as "not checked" or behind an explicit local flag only). In checks context, real
                   content under content/ is also checked and reported non-blocking in pre-content.
                4. Fixture behaviour (M1 plan §4.1): every error rule has a fixture proving the error is reported
                   and publishing blocked; every warning rule a fixture proving it's reported and publishing goes
                   ahead; a coverage test fails if any §7 rule lacks a fixture or its severity differs. Each
                   fixtures/content/rules/<RULE-ID>/ folder (or sub-folder) is one isolated content set and must
                   trigger only its rule (verify the T2 cross-entry fixtures and fix them if needed).
                5. Resolve: drops drafts and temp-marked content, resolves references, derives Timeline, toolbox,
                   map places, hero sub-line, exhibits and teaser (content-model §5), converts prose mdast to the
                   published richText (raw HTML dropped and reported), and produces a document that validates
                   against publishedSiteSchema (public) or previewSiteSchema (--preview). A test resolves
                   fixtures/content/valid/ and validates it.
                6. Build: writes .generated/public/site.json (or .generated/preview/site.json), runs `next build`
                   with MYSPACE_DATA_FILE pointing at it; public output in out/; preview output in its own folder
                   (git-ignored, never deployed) with drafts and a PREVIEW marker. Public and preview never mix.
                7. Verify (on out/): no draft or temp content or IDs (DRAFT-IN-OUTPUT), no unreviewed phone-like
                   text, no content media files (MEDIA-OUTPUT-COPY: no image/video files from content; the
                   repository's own static assets are allowed by an explicit list), out/404.html exists, in
                   release mode no sample- IDs or banner marker; adds up Home's first-visit bytes from out/ and
                   WARNS on overrun of the 1 MB target (D-067, D-082; T7 does the real browser measurement).
                   Seeded-violation tests for each.
                8. `suite` runs the pipeline instead of a bare `next build` (lint, format:check, typecheck, test,
                   then `publish` in the local context with fixtures), so it passes with the current app and with
                   T6's app later. No other package.json change; no new packages.
                9. `npm run suite` passes from a clean `npm ci`; the guard (`node scripts/ci/check-workflow-
                   credentials.mjs`) still passes.
Checks:         npm run suite (clean npm ci first); the credential guard. git status clean after the commit.
Deliverables:   Commits on feature/pipeline_core (imperative, citing IDs, ending with the Co-Authored-By line),
                and a hand-off report (collaboration.md §5 format).
Out of bounds:  docs/ (D-132), CLAUDE.md, _handoff/, dependencies in package.json, package-lock.json, next.config.ts,
                src/app/ (T6, in parallel), src/design-system/, .github/, scripts/ci/, the published shape and other
                contract code (propose changes instead), decisions, resolving contradictions (report them),
                merging, deleting branches, pushing.
Working folder: /Users/parasrawat/dev/projects/mySpace-worktrees/feature-pipeline_core
```

### T6 · `feature/site_skeleton`
```
Task:           feature/site_skeleton · Parent: PCR-m1_foundations · Role: Development
Goal:           The bare, unstyled site: every address as a pre-rendered page from the published data, the 404,
                the sitemap, tabs, the D-142 prefetch trigger and the banners. No design system yet (M2).
Implements:     D-062, D-063, D-065, D-135, D-136, D-137, D-142, D-151 (banner), D-152 (photos through the
                Photo component); FR-GLB-05, FR-GLB-09, FR-GLB-11, FR-GLB-12; overview.md §5–§6; modules.md §5
                (Data access, Frame, Navigation, Sections); evaluation.md §5; the M1 plan §4 T6.
Read:           the PCR record ("Shared hot spots", the T3 and T5a hand-offs), docs/architecture/overview.md §5–§6,
                modules.md §3, §5–§7, docs/tech/evaluation.md §3–§5, docs/product/requirements.md (the FR-GLB
                items), src/contract/published/** (the shape and its helpers), src/design-system/photo/**,
                fixtures/published/sample-site.json, fixtures/media/.
Owns:           src/app/** (routes, layout, not-found, sitemap, the data access module, the frame skeleton,
                the prefetch trigger, banners, a plain richText renderer), tests/unit/app/** (new).
Depends on:     T5a (merged). Runs in parallel with T5; merges after T5.
Acceptance:     1. Data access (one module, e.g. src/app/_data/): the only loader of published data. Reads the file
                   named by MYSPACE_DATA_FILE (default .generated/public/site.json) at build time, validates it
                   with siteDocumentSchema, fails clearly if missing or invalid, and hands each page only its own
                   slice. No content parsing, no image fetching.
                2. Routes: /, /workbench, /timeline, /beyond-work, /whats-next, /projects/[id], /trips/[id] with
                   generateStaticParams and dynamicParams = false; not-found.tsx → out/404.html (marked noindex).
                   Every page shows its slice plainly (headings, titles, summaries, dates, lists, prose through
                   the richText renderer with plain React elements, never dangerouslySetInnerHTML; anchored
                   entries with id = anchor). Unstyled apart from a minimal SCSS Module if needed.
                3. Metadata: title, description and canonical address from each page's meta; site-level
                   preview card (D-043) from site values. Sitemap via src/app/sitemap.ts from the canonical pages
                   only (no fragments, no 404).
                4. Frame skeleton in the root layout: the five tabs as plain <Link prefetch={false}>, the
                   résumé link, owner name, footer; the layout never reloads between tabs (App Router).
                5. D-142 prefetch trigger (client component, Home only): after Home's `load`, requestIdleCallback
                   with a 2 s timeout, or where unsupported (feature detection) a fixed 1 s setTimeout after
                   `load`; always the same four routes in the same order via router.prefetch. Tabs never
                   prefetch on view. Unit-tested with fakes (both paths, order, exactly once).
                6. Banners: SAMPLE DATA when build.sampleData is true; PREVIEW when build.mode is preview; each
                   with a stable marker (e.g. data-banner="sample-data") that T5's release verify searches for.
                7. Photos only through src/design-system/photo (priority only for the single hero photo; each slot
                   passes a fixed ratio). Placeholder photos come from the sample data (example.com).
                8. Works without scripts (static HTML for every page; no content hidden behind JS). No new
                   packages; no package.json, next.config.ts or contract changes (propose instead).
                9. Checks: lint, format:check, typecheck and test pass; `MYSPACE_DATA_FILE=fixtures/published/
                   sample-site.json npx next build` passes and out/ has every page from the sample plus 404.html
                   and sitemap.xml. (The plain `npm run suite` build step needs T5's pipeline, so it is expected to
                   fail on this branch until T5 is merged; say so in the hand-off.)
Checks:         As in criterion 9 (clean npm ci first). git status clean after the commit.
Deliverables:   Commits on feature/site_skeleton (imperative, citing IDs, ending with the Co-Authored-By line),
                and a hand-off report (collaboration.md §5 format).
Out of bounds:  docs/ (D-132), CLAUDE.md, _handoff/, package.json, package-lock.json, next.config.ts, src/contract/,
                src/pipeline/ (T5, in parallel), src/design-system/, .github/, scripts/, tests/e2e/ (T7), decisions,
                resolving contradictions (report them), merging, deleting branches, pushing.
Working folder: /Users/parasrawat/dev/projects/mySpace-worktrees/feature-site_skeleton
```

### T8 · `feature/ci_hardening`
```
Task:           feature/ci_hardening · Parent: PCR-m1_foundations · Role: Development
Goal:           Close the whole-PCR review's CI and privacy findings before the first push.
Implements:     D-150 (compensating controls), D-010, NFR-PRIV (no external requests from the build beyond what's
                needed), the owner's decision of 2026-12-14.
Read:           the PCR record (T4 brief, hand-off and reviews; "Whole-PCR · QA review"; Backlog),
                docs/process/workflow.md §16, docs/tech/evaluation.md §7–§8, scripts/ci/**, .github/workflows/**,
                src/pipeline/build.ts, tests/unit/ci/**.
Owns:           src/pipeline/build.ts (the `next build` environment only) and its test; scripts/ci/
                check-workflow-credentials.mjs (+ .d.mts) and tests/unit/ci/check-workflow-credentials.test.ts;
                .github/workflows/content-build.yml (the deploy step's command and env only; plus workflow-level
                env if needed for item 1); .github/workflows/checks.yml (workflow-level env for item 1 only);
                tests/unit/ci/workflows.test.ts (expectations for those changes); .prettierignore; the sample
                origin in src/pipeline/run.test.ts and source.test.ts.
Acceptance:     1. Next.js telemetry is off for every build: the pipeline sets NEXT_TELEMETRY_DISABLED=1 in the
                   environment it gives `next build` (covers local, CI and the e2e temp-copy build), and both
                   workflows set it at workflow level too. A unit test asserts the pipeline's env.
                2. The credential guard also fails on: (a) any `${{ ... }}` expression inside a `run:` that reads
                   attacker-influenced context — github.head_ref, github.event.* (titles, bodies, messages, refs,
                   labels, names, emails), inputs.*, github.event.inputs.*, steps.*.outputs.*, needs.*.outputs.* —
                   while still allowing the existing constant expression in content-build's build step (decide a
                   precise, documented rule; prefer "only these known-safe contexts may appear in run:" over a
                   blocklist if it stays simple); (b) `environment:` on any job (D-150: no GitHub environments on
                   Free) unless explicitly listed; (c) a deploy-staging step `env` that sets GITHUB_*, RUNNER_*,
                   or any variable the re-check step reads, or a re-check step that is not the job's first step.
                   Seeded-violation tests for each; the real workflows pass.
                3. The deploy step passes the token only through the VERCEL_TOKEN environment variable (no
                   `--token` argument); check from the Vercel CLI's own docs or source in node_modules/vercel if
                   present (not installed: read the pinned version's README via `npm view` is NOT allowed — no
                   network; rely on the documented VERCEL_TOKEN env support and say so in the hand-off).
                   The guard keeps the token referenced only by deploy-staging; workflows.test.ts updated.
                4. The sample non-placeholder origin in run.test.ts and source.test.ts becomes a neutral invented
                   host (e.g. https://site.test or https://example.org — not a real person's domain); tests pass.
                5. `.generated/` listed in .prettierignore.
                6. Clean `npm ci`, `npm run suite` exit 0, the guard passes; no dependency or lockfile changes.
Checks:         npm run suite (clean npm ci first). git status clean after the commit.
Deliverables:   Commits on feature/ci_hardening (imperative, citing IDs, ending with the Co-Authored-By line), and
                a hand-off report (collaboration.md §5 format).
Out of bounds:  docs/ (D-132), CLAUDE.md, _handoff/, dependencies, package-lock.json, any other part of src/**,
                other workflow steps or jobs, vercel.json, scripts/ci/build-output.mjs, merging, pushing,
                deleting branches, downloading anything, network access.
Working folder: /Users/parasrawat/dev/projects/mySpace-worktrees/feature-ci_hardening
```

### T7 · `feature/guardrails_and_checks`
```
Task:           feature/guardrails_and_checks · Parent: PCR-m1_foundations · Role: Development
Goal:           The automated guardrails and browser checks that make M1's acceptance testable: the dependency
                check, the content-only check, end-to-end browser tests on a Vercel-like static server,
                accessibility checks, the NFR-PERF-02 measurement and Lighthouse lab checks, all wired into
                the full suite and CI.
Implements:     D-094, D-146 (guardrail tools), D-120 (full suite), D-142, D-062, D-063, D-065, D-067, D-082;
                FR-GLB-09, FR-GLB-11 (what exists in M1), FR-GLB-12, NFR-PERF-01, NFR-PERF-02, NFR-SEO-01,
                NFR-A11Y items, NFR-MAINT-01; modules.md §3, §5, §7, §10; evaluation.md §5, §6, §14; the M1 plan
                §4 T7 and §4.3.
Read:           the PCR record (all hand-offs and reviews, "Shared hot spots", Backlog), docs/architecture/
                modules.md (§3, §5, §7, §10), overview.md §5–§6, docs/tech/evaluation.md §5, §6, §14,
                docs/product/requirements.md (FR-GLB, NFR-PERF, NFR-SEO, NFR-A11Y, NFR-MAINT), vercel.json,
                scripts/ci/build-output.mjs, src/pipeline/** (CLI and verify), src/app/**, fixtures/**.
Owns:           .dependency-cruiser.cjs (new), tests/e2e/** (new), tests/perf/** (new), lighthouserc.* (new),
                playwright.config.ts, scripts/test-server/** (new), the "e2e", "suite" and new guard/perf script
                entries in package.json (no dependency changes), the one install step for Playwright's Chromium
                in .github/workflows/checks.yml (the credential guard must still pass), tests next to the code.
Depends on:     T4, T5, T6 (merged); Playwright's Chromium installed locally (owner-approved download).
Acceptance:     1. Dependency check (dependency-cruiser) fails the build on: Design system importing anything but
                   tokens/itself; Contract importing Pipeline/App/Design system; Pipeline importing App/Design
                   system; App importing Pipeline or contract internals (only contract/published and its
                   client-safe addresses.ts); one section importing another; client components importing fs
                   or the data loader; anything importing tests/fixtures from production code. Seeded-violation
                   tests prove each rule fails.
                2. Content-only check (D-094, NFR-MAINT-01): publishes fixtures/content/valid/ (sample entries of
                   every type and every block) through the real pipeline and app with no code change, and asserts
                   every entry appears on its page.
                3. Static test server matching Vercel's behaviour for out/ (cleanUrls, trailingSlash false, the
                   vercel.json headers, a real 404 status with 404.html, no catch-all rewrite), Node only, no
                   new packages; used by Playwright's webServer.
                4. Playwright end-to-end (Chromium): every route returns 200 directly and on refresh; tab
                   navigation keeps the layout (no reload) and adds one history step; back and forward restore
                   the page; fragment addresses open the page at the anchor; an unknown address returns HTTP 404
                   with the noindex 404 view; every page's content is present with JavaScript disabled; tabs and
                   in-page links don't prefetch on view or hover; the D-142 trigger fires after load (both the
                   requestIdleCallback path and the forced 1 s fallback) with the four routes exactly once;
                   photos render from example.com references (requests to the external host are intercepted
                   and fulfilled locally, so no network); the SAMPLE DATA banner shows; titles, descriptions and
                   canonical links per page in a real browser (NFR-SEO-01).
                5. Accessibility with axe-core on every page (no serious or critical violations; anything
                   unavoidable in the unstyled skeleton listed and justified in the hand-off).
                6. NFR-PERF-02 measurement exactly as evaluation.md §6 describes (CDP, per-hop byte counting,
                   redirects, cache, failed requests, the window ending after the four prefetches and 2 s of
                   quiet; 390 px and 1366 px), with redirect and failing-request fixtures proving the counting;
                   Resource Timing as a diagnostic only; advisory (reports, never fails the build, D-082).
                7. Lighthouse CI (@lhci/cli) on the built site through the static server, using Playwright's
                   Chromium: LCP and CLS assertions and the blocking-time proxy per NFR-PERF-01, blocking where
                   the requirement says blocking; no upload to any server (local or temporary-public storage
                   off).
                8. Wiring: `npm run suite` = lint, format:check, typecheck, unit tests, the dependency check, the
                   credential guard, publish, then e2e + a11y (+ Lighthouse if it fits the suite's time budget;
                   otherwise a separate `npm run perf` that CI also runs). checks.yml installs Playwright's
                   Chromium (pinned to the lockfile's Playwright version, `npx playwright install --with-deps
                   chromium`) before the suite; the credential guard passes; no secrets.
                9. From a clean `npm ci`, the full suite passes locally; no dependency or lockfile changes; no
                   network beyond the already-installed browser (external hosts intercepted in tests).
Checks:         npm run suite (clean npm ci first); the credential guard. git status clean after the commit.
Deliverables:   Commits on feature/guardrails_and_checks (imperative, citing IDs, ending with the Co-Authored-By
                line), and a hand-off report (collaboration.md §5 format) that maps every M1 plan §4.3 item and
                every evaluation.md §14 item to the check that covers it (or "Phase D, on staging").
Out of bounds:  docs/ (D-132), CLAUDE.md, _handoff/, dependencies in package.json, package-lock.json,
                next.config.ts, src/** (report defects in the hand-off as proposals; don't fix them), fixtures/**
                (except new e2e-only fixtures under tests/), .github/ except the one install step, scripts/ci/,
                decisions, resolving contradictions (report them), merging, deleting branches, pushing,
                downloading anything.
Working folder: /Users/parasrawat/dev/projects/mySpace-worktrees/feature-guardrails_and_checks
```

### T4 · `feature/ci_workflows`
```
Task:           feature/ci_workflows · Parent: PCR-m1_foundations · Role: Development
Goal:           Write the GitHub Actions workflows, the token-free prebuilt-output step, vercel.json and the
                credential guard, exactly as D-150/D-151 and workflow.md §16 define them.
Implements:     D-104, D-107, D-143, D-144 (as clarified), D-150, D-151; evaluation.md §7, §8, §14 items 2–5;
                M1 plan T4 with C5, C6, C10.
Read:           docs/process/workflow.md §16, docs/tech/evaluation.md §7–§8 and §14, D-143/D-144/D-150/D-151 in
                docs/decisions.md, docs/process/setup.md (variable and secret names).
Owns:           .github/** , vercel.json, scripts/ci/**, tests/unit/ci/**.
Depends on:     T1 (merged)
Acceptance:     1. .github/workflows/checks.yml: runs on every branch (push and pull_request); permissions
                   contents: read only; no secrets; no id-token; Node from .nvmrc; npm ci; npm run suite.
                2. .github/workflows/content-build.yml with two jobs:
                   - build: triggers push to develop and main, plus workflow_dispatch; permissions contents: read;
                     NO secrets referenced; npm ci; `npm run publish` (T5 implements it; pass no source flags);
                     then `node scripts/ci/build-output.mjs`, which turns out/ into Vercel Build Output API v3
                     (.vercel/output) WITHOUT the Vercel CLI or any token; uploads it as artifact "site".
                     On develop a missing out/ fails the job; elsewhere (main in pre-content) no output means
                     nothing is uploaded.
                   - deploy-staging: needs build; runs only when github.event_name == 'push' and
                     github.ref == 'refs/heads/develop' (re-checked in a first step); no checkout, runs no app
                     code; downloads that run's "site" artifact; installs only the Vercel CLI at an exact pinned
                     version with --ignore-scripts; runs `vercel deploy --prebuilt` (preview, never --prod) with
                     VERCEL_TOKEN_STAGING (secret) and VERCEL_ORG_ID / VERCEL_PROJECT_ID (repository variables).
                     It is the ONLY job that references the token. A concurrency group stops overlapping deploys.
                   A manual (workflow_dispatch) run never deploys.
                3. No production workflow, no production token, no id-token: write anywhere, no Google anything.
                4. Every third-party action pinned to a full commit SHA, with the version in a comment.
                5. vercel.json: git.deploymentEnabled false; clean addresses; the headers the docs require;
                   no rewrites or redirects. build-output.mjs reads vercel.json as the single source and writes
                   the equivalent config.json (clean addresses, headers, real 404: unknown paths serve 404.html
                   with HTTP 404, no catch-all). Choosing this script over `vercel build` is the C5 "to verify"
                   choice, because C10 keeps the Vercel CLI out of the build job: say so in the hand-off.
                6. scripts/ci/check-workflow-credentials.mjs (the guard): fails if any job other than
                   deploy-staging references VERCEL_TOKEN_STAGING, if any workflow requests id-token: write, or
                   if any action isn't SHA-pinned. Tests in tests/unit/ci/ prove it passes on the real workflows
                   and fails on seeded violations of each rule.
                7. Tests in tests/unit/ci/ for build-output.mjs, run against a small synthetic out/ fixture:
                   config.json is valid v3, has the headers, no rewrites/catch-all, 404 handled with status 404,
                   clean addresses.
                8. `npm run suite` passes; no change to package.json or package-lock.json (propose instead).
Checks:         npm run suite (clean npm ci first); YAML of both workflows parses; guard passes on the real files.
Deliverables:   Commits on feature/ci_workflows (imperative, citing IDs, Co-Authored-By line) and a hand-off.
Out of bounds:  docs/ and every canonical doc, CLAUDE.md, _handoff/, package.json, package-lock.json, src/**,
                any other file not listed, creating or changing anything on GitHub or Vercel, running workflows,
                using any token, decisions, merging, deleting branches, pushing.
Working folder: /Users/parasrawat/dev/projects/mySpace-worktrees/feature-ci_workflows
```

## Hand-off reports and reviews

### T1 · hand-off (development agent, 2026-12-13)
- **Status:** done · **Commit:** `2af31923cce10c07fffeb2a5ed8f2f6aff18bf93`
- **Changed:** `package.json`, `package-lock.json`, `.nvmrc` (26), `.gitignore`, `tsconfig.json`, `next.config.ts`,
  `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `vitest.config.ts`, `playwright.config.ts`,
  `src/app/layout.tsx`, `src/app/page.tsx`, `scripts/not-implemented.mjs`, `tests/unit/smoke.test.ts`, and
  `.gitkeep` files in `content/`, `fixtures/`, `src/contract/`, `src/pipeline/`. Orchestrator check: only owned
  files changed; nothing under `docs/`, `CLAUDE.md` or `_handoff/`.
- **Checks (reported):** clean `npm ci` (0 vulnerabilities); `npm run suite` exit 0; `npm run e2e` exit 0 (no
  tests); `check`/`publish`/`verify` exit 1 naming T5; ESLint and Prettier ignore `docs/`, `_handoff/`,
  `CLAUDE.md`, `*.md`; no browser download; no emails or phone numbers in the diff.
- **Versions:** Node 26.15.0, npm 11.21.3 · next 16.5.1, react and react-dom 19.3.1, zod 4.6.7, unified 11.0.5,
  remark-parse 11.0.0, remark-frontmatter 5.0.0, remark-directive 4.0.0, yaml 2.9.1 · typescript 6.0.3,
  sass 1.109.0, vitest 5.1.2, @playwright/test 1.66.0, @axe-core/playwright 4.14.1, @lhci/cli 0.17.0,
  dependency-cruiser 18.9.1, eslint 9.39.5, eslint-config-next 16.5.1, prettier 3.10.2, @types/node 26.6.12,
  @types/react 19.3.3, @types/react-dom 19.3.0 (all exact).
- **Version limits (reported):** TypeScript held at 6.0.3 (latest 7.0.2), because eslint-config-next's
  typescript-eslint needs `<6.1.0`. ESLint held at 9.39.5 (latest 10.x), because eslint-config-next's plugins
  accept only ESLint 9; npm marks ESLint 9 as no longer supported.
- **Limits (reported):** sharp 0.35.6 only as next's optional dependency, unused (images unoptimized);
  npm 11 skipped install scripts for @parcel/watcher and fsevents without breakage; `"type": "module"`, so
  CommonJS configs use `.cjs`.

### T1 · QA review (independent reviewer, 2026-12-13)
- **Commit reviewed:** `2af31923cce10c07fffeb2a5ed8f2f6aff18bf93`, in a detached review worktree (removed afterwards).
- **Acceptance:** criteria 1–9 all met, each checked independently. Both version-limit claims confirmed
  from the installed packages' peer ranges. The lockfile resolves only from registry.npmjs.org and includes
  the Linux binaries CI needs.
- **Findings:**
  1. *Major:* `next dev` (16.5.1) writes an `AGENTS.md` at the repository root, addressed to AI agents, which
     competes with CLAUDE.md (D-132) and dirties the tree. Fix: `agentRules: false` and
     `experimental.agentUpgrade: false` in `next.config.ts`.
  2. *Minor:* Vitest doesn't resolve the `@/*` alias.
  3. *Minor:* ESLint 9 is deprecated upstream (held for eslint-config-next).
  4. *Nit:* Vitest skips `*.test.tsx`.
  5. *Nit:* lint warnings don't fail the suite.
  6. *Nit:* the not-implemented message with no argument.
- **Verdict:** changes needed (Finding 1).
- **Orchestrator decision:** fixes 1, 2, 4, 5, 6 sent back to the T1 development agent on the same branch
  (collaboration.md §5). Finding 3 and the TypeScript hold go to the owner with the merge request.
- **Open for T5:** how `check`, `publish` and `verify` run TypeScript. No runner is installed; Node 26's type
  stripping needs explicit `.ts` extensions and doesn't resolve `@/*`. T5 decides (tsconfig change or a
  package proposal).

### T1 · hand-off after review fixes (development agent, 2026-12-13)
- **Status:** done · **Commit:** `e1192b0c45e0dec2fc8400e99ec7ddb14683e738` (on `2af3192`)
- **Changed since `2af3192`:** `next.config.ts` (`agentRules: false`, `experimental.agentUpgrade: false`),
  `vitest.config.ts` (`resolve.tsconfigPaths`, `.ts` and `.tsx` tests), `tsconfig.json` (`tests/**/*.tsx`
  included, so the alias resolves in `.tsx` tests), `package.json` (`lint` with `--max-warnings 0`),
  `scripts/not-implemented.mjs` (no-argument message). No dependency changes.
- **Checks (reported):** `next dev` run created no `AGENTS.md`; alias checked in `.ts` and `.tsx` tests with
  throwaway files (deleted); clean `npm ci` and `npm run suite` exit 0; `check` exits 1 naming T5.
- **Re-review:** on `e1192b0`, in a new detached review worktree (removed afterwards).

### T1 · QA re-review (fresh independent reviewer, 2026-12-13)
- **Commit reviewed:** `e1192b0c45e0dec2fc8400e99ec7ddb14683e738`. Lockfile unchanged; only T1-owned files changed.
- **Fixes:** F1, F2, F4, F5 and F6 resolved, each with a control. Without the two options, `next dev` does
  generate `AGENTS.md`. Without `tsconfigPaths`, the alias tests fail. Plain `eslint` passes the seeded
  warning that the `--max-warnings 0` flag fails.
- **Criteria 1–9:** still met (clean `npm ci`, `npm run suite` exit 0, `out/index.html` and `out/404.html`).
- **Findings:** two nits. (1) The `tests/**/*.tsx` tsconfig line isn't needed for the alias, but it is needed
  so `tsc` type-checks `.tsx` tests. Kept. (2) Next logs `⨯ agentUpgrade` under Experiments; expected.
- **Verdict:** recommend merge.
- **For the owner, with the merge request:** TypeScript held at 6.0.3 (latest 7.0.2) and ESLint at 9.39.5
  (latest 10.x, deprecated upstream), both forced by eslint-config-next 16.5.1's peer ranges.

### T4 · hand-off (development agent, Sonnet high, 2026-12-13)
- **Status:** done · **Commit:** `9b767b8` (f9829a4 prebuilt-output script and `vercel.json`, 0cf77e3 workflows,
  9b767b8 guard). Orchestrator check: only owned paths changed; `package.json` and lockfile untouched.
- **Delivered:** `checks.yml` (every branch, `contents: read`, no secrets); `content-build.yml` (`build` with no
  secrets, `npm run publish` then `scripts/ci/build-output.mjs`, artifact `site`; `deploy-staging` only on a push
  to `develop`, no checkout, Vercel CLI 69.1.0 with `--ignore-scripts`, `--prebuilt --environment=preview`,
  token only on that step); `vercel.json` (Git deployments off, clean addresses, no trailing slash, headers, no
  rewrites); the guard with 33 seeded-violation tests; 99 tests in all; suite exit 0.
- **C5 choice:** the token-free output comes from `build-output.mjs`, not `vercel build`, because C10 keeps the
  CLI out of the build job. The agent compared its output locally with `vercel build` from CLI 69.1.0 on a
  throwaway project (fake IDs, no token, no deploy): identical except the 404 route's pattern.
- **Pins:** checkout v7.0.1, setup-node v7.2.0, upload-artifact v7.0.2, download-artifact v8.0.2, each to a
  full SHA.
- **Owner questions raised:** the default header set (nosniff, strict-origin-when-cross-origin referrer,
  X-Frame-Options DENY, immutable cache on hashed assets; no CSP); the `ubuntu-24.04` runner pin; no npm
  cache in CI; the guard's extra rules.
- **Limits:** only Phase D can show the workflows run on GitHub and deploy on Vercel; the build job fails at
  `npm run publish` until T5 lands.
- **Review:** on `9b767b8`, in a detached review worktree (removed afterwards).

### T4 · QA review (independent reviewer, Sonnet high, 2026-12-13)
- **Verdict:** recommend merge. Criteria 1–8 met; suite exit 0 (99 tests); guard passes on the real files; the
  four action SHAs confirmed against the tags; the generated routes checked against Vercel's public source.
- **Security:** only the deploy step references the token; no untrusted `${{ github.* }}` in `run:`; a manual or
  pull-request run can't deploy; no path to production.
- **Findings:** (1) the 404 route pattern differs from `vercel build`, justified, Phase D confirms; (2) the guard
  misses `secrets.*`, lower-case `tojson(secrets)` and bare `secrets`; (3) the guard misses a job-level token
  `env` in `deploy-staging` and checks the deploy `if` by substring; (4) each staging deploy gets a unique URL,
  with no stable alias (owner question); (5)–(9) nits: token on the command line (masked; Vercel's documented
  form), `/404` served with 200 as in upstream clean URLs, `deploy-staging` could use `permissions: {}`, checks
  cancel-in-progress, no standalone guard script; (10) T5 must define the source for a manual run on another
  branch and exit 0 with no output on `main` in `pre-content`.
- **Orchestrator decision:** findings 2, 3 and 7 fixed on the branch before merging (hardening a D-150
  compensating control); then a re-review. Findings 1, 6 and the T5 note go to Phase D and T5; finding 4 and the
  header, runner, cache and extra-guard-rule questions go to the owner.

### T4 · hardening hand-off (development agent, 2026-12-13)
- **Commit:** `8c21a7c` (on `9b767b8`). The guard checks every `secrets` mention in any case (dynamic access,
  whole-object, bare); allows the token only as the deploy step's env value, written exactly; checks the
  deploy `if` and the first re-check step exactly; requires `permissions: {}` on `deploy-staging`, which is set.
  103 more seeded violations; suite exit 0 (142 tests); guard passes on the real workflows.
- **Owner question raised:** the guard is strict enough that a step merely named "Check secrets" fails it.
- **Re-review:** on `8c21a7c` (review worktree removed afterwards).

### T4 · QA re-review (fresh independent reviewer, Sonnet high, 2026-12-13)
- **Verdict:** recommend merge. F2, F3a, F3b and F7 resolved, each checked by seeding violations into the guard
  CLI (about 85 cases, including a second workflow file, YAML tricks, `format()` and `join()` around secrets, and
  multi-line `if`). No bypass of "only the deploy step can reference the token, and only on a push to `develop`"
  by workflow shape. `permissions: {}` is safe for a same-run download according to the pinned action's own
  docs; Phase D confirms. Criteria 1–8 still met; suite exit 0 (142 tests).
- **Nits (backlog, not blocking):** `environment:` on `deploy-staging` and `env` overrides on the re-check
  step aren't constrained (the exact job `if` still gates the job); what the deploy step does with the token is
  beyond a detective guard.

### T2 · hand-off (development agent, Sonnet high, 2026-12-13)
- **Status:** done · **Commit:** `b1dbedf` (5 commits on `312df98`). Orchestrator check: changes in
  `src/contract/`, `templates/`, `fixtures/content/`, plus removal of the `fixtures/.gitkeep` placeholder
  (harmless now that `fixtures/content/` exists). `package.json` and lockfile untouched.
- **Delivered:** schemas for the shared structure, 8 entry types and 11 blocks; the photo-reference shape
  (`photoUrlSchema` for T3 to extend); the parser on the syntax tree; `validateContentFile()`; JSON Schema export
  that throws on anything unrepresentable; a catalogue of the 28 §7 rules (22 errors, 6 warnings; T2 13, T3 3,
  T5 12); templates and README; 26 valid samples and 22 rule-fixture folders, all `sample-` IDs; 110 tests;
  suite exit 0.
- **Readings it chose where the docs are silent (reversible):** the file format (front matter plus fixed `##`
  headings, `:::build-log` blocks), the `temp:` list, dates as quoted text, alt text required on drafts too,
  field shapes for the ledger, score sheet, Now receipt and exhibits, a 160-character summary warning, and
  others. Listed in full in the hand-off; the review judges which the owner should confirm.
- **Review:** on `b1dbedf` (interrupted by a usage limit, resumed; review worktree removed afterwards).

### T2 · QA review (independent reviewer, Sonnet high, 2026-12-13)
- **Verdict:** recommend merge. Criteria 1–9 met (criterion 6 for blocks: block templates carry one expected
  SAFE-TEMP-MARKER error, because blocks have no draft state under D-054). No mismatch with content-model.md,
  checked field by field. Catalogue recounted against §7 (22 errors, 6 warnings). No regex block validation;
  schema code doesn't import parse, validate or JSON Schema; about 20 malformed inputs give FORMAT diagnostics
  without crashes. Suite exit 0 (110 tests). No emails or real names; every ID `sample-`; only the marked
  synthetic phone fixture.
- **Findings (minor):** (2) a blank YAML value reports a raw type error instead of STRUCT-REQUIRED-FIELD;
  (3) an empty "not used" field still errors, though §7 says "has a value"; (4) an unquoted year reports twice;
  (5) a `#` heading inside an entry body is silently absorbed. **Nits:** build-log sub-headings, the word
  "block" used for build-log blocks, no zero-featured fixture, years 0–99.
- **Owner questions:** the authoring format (especially `:::build-log` with a YAML fence), the `temp:` list
  design, alt text on drafts, and `ticket-NN` IDs.
- **For T5:** treat each `fixtures/content/rules/<RULE-ID>/` folder as its own content set and verify each
  triggers only its rule. MEDIA-OUTPUT-COPY is the D-152 reading of §7's last media item ("no media files in
  `out/`").

### T2 · fixes hand-off (development agent, 2026-12-13)
- **Commit:** `b31e967` (1194d0c code and tests, b31e967 fixtures and templates; on `b1dbedf`). Only owned paths.
- **Owner decisions applied:** alt text enforced for published photos only (`altTextWhenPublished()` in
  `src/contract/media/alt-text.ts`, applied in every record that holds photos; build-log entries judged by their
  own state); ticket IDs `ticket-NN` matching `number` (FORMAT-TICKET-ID, outside the §7 catalogue, which stays
  22 + 6); the build-log format and `temp:` list unchanged.
- **Findings fixed:** blank values count as missing; blank "not used" fields pass; one date diagnostic per
  problem; `#` headings reported; build-log sub-headings allowed; "build-log entry" wording; a zero-featured
  fixture (`SITE-FEATURED-PROJECT/none-featured/`; a rule folder with sub-folders holds one content set per
  sub-folder).
- **Checks (reported):** clean `npm ci`, suite exit 0, 133 tests.
- **For T3:** URL rules extend `photoUrlSchema`; decide whether they apply to published photos only (§7 says
  "published photo URL"); new photo-holding fields must use `altTextWhenPublished()`.
- **Re-review:** on `b31e967` (review worktree removed afterwards).

### T2 · QA re-review (fresh independent reviewer, Sonnet high, 2026-12-13)
- **Verdict:** recommend merge. Decisions A–C and findings 2–8 resolved, checked with about 70 probe cases; every
  photo-holding field is wrapped by the published-only alt rule; the catalogue still 22 + 6; union flattening
  and `ruleCheckEach` hide no errors (date diagnostics are now more precise). Suite exit 0 (133 tests).
- **Minor, carried forward:** (1) the fixture convention (a rule folder with sub-folders holds one content set
  per sub-folder) goes into the T5 brief; (2) `""` or `[]` in a "not used" field still errors (backlog, small);
  (3) a null list item gives a type message; (4) `Ticket-01` or number 0 reports two codes; (5) the tickets
  template's `ticket-07` should be a placeholder; (6) cross-field checks wait until required fields are fixed.

### T3 · hand-off (development agent, Sonnet high, 2026-12-13)
- **Status:** done · **Commit:** `2a03a16` (4 commits on `51259b8`).
- **Delivered:** `checkPhotoUrl` and the sharing-page pattern list; `photoRulesWhenPublished()` (alt text plus
  the three URL rules, published records only) wrapped around every photo-holding record and `diagram.url`;
  14 rule fixtures; `fixtures/media/` example URLs on `example.com`; the unstyled `Photo` component in
  `src/design-system/photo/` (plain values, lazy by default, eager and high priority for the hero, fixed-ratio
  slot, refuses non-HTTPS). Suite exit 0, 308 tests; no new packages; no network.
- **Orchestrator calls:** the one-line wrapper swaps in five record schemas (outside T3's listed folders) are
  accepted as needed for criterion 1; `enforcedNowRules()` updated to count the T3 rules (`2a03a16`);
  `referrerPolicy="no-referrer"` not added for now (vercel.json already sends only the origin cross-site).
- **Notes for T6 and T7:** use `priority` only for the single hero photo (React adds a preload link for it);
  pass each slot's fixed ratio (the 4 / 3 default is a placeholder); use `fixtures/media/urls.ts`.
- **Review:** on `2a03a16` (review worktree removed afterwards).

### T3 · QA review (independent reviewer, Sonnet high, 2026-12-13)
- **Verdict:** recommend merge. Criteria 1–9 met. A mutation scan over every valid fixture put bad URLs in
  every photo-holding field: one diagnostic each, at the right path, published only (blocks always).
  SAFE-ALT-TEXT output byte-identical to before. About 130 tricky URLs checked; one verdict each. Suite exit 0,
  308 tests; catalogue 28 = 22 + 6; no network or new packages.
- **Minor and nits:** trailing-dot hosts (`drive.google.com.`) and Workspace Drive paths (`/a/<domain>/file/`)
  slip past the sharing list; a wrong comment about %-escapes; `m.` subdomains and SharePoint links not
  listed; messages could name the service and mention spaces; `https://@host` passes; Photo renders a
  missing alt as decorative; JSON Schema test doesn't assert the media rules.
- **Orchestrator decision (implementation level):** fix these before merge. Whitespace stays an error, with a
  clearer message; Drive `uc?export=view` counts as a direct address (it serves the file).

### T3 · fixes hand-off and QA re-review (2026-12-13)
- **Fixes:** `39442b1` (8 files, all in T3's folders): trailing-dot and percent-encoded hosts and paths;
  Drive flagged on every path except `/uc` and `/thumbnail`; any subdomain of a sharing host (except known
  direct hosts) and SharePoint; messages name the service and mention spaces; empty credentials rejected;
  Photo marks missing alt with `data-missing-alt`; JSON Schema test asserts the media rules. Suite exit 0,
  317 tests.
- **Re-review (fresh reviewer):** recommend merge. All eight items resolved (about 65 probes; a seeded
  untagged refinement still makes the export throw); no regressions; no direct images falsely flagged.
  Residual, not blocking: `/ucfoo` counts as direct; two trailing dots escape detection (academic);
  the media check duplicates `ruleCheckEach`'s tagging on purpose.

### T5a · hand-off (development agent, Sonnet high, 2026-12-13)
- **Commit:** `59fd69d` (3 commits on `ba65614`): `.ts` import extensions and the two tsconfig flags (Node 26
  runs the contract with no runner, proved by a spawn test); the published data shape in
  `src/contract/published/` (one document: `build`, `site`, `sections`, a slice per page, `notFound`,
  project and trip pages, a preview-only sidecar); prose as a strict `richText` tree (orchestrator decision:
  no Markdown strings, no HTML, no images, safe link schemes only); `fixtures/published/sample-site.json`.
  Suite exit 0, 356 tests.
- **Readings accepted by the orchestrator:** hero sub-line place; a case study's `confidential` flag stays
  out of public data; the Workbench carries the featured project's build log; the pipeline sorts the Timeline
  newest first with "now" first; build-log titles fall back to a readable label; a preview sidecar.

### T5a · QA review (independent reviewer, Sonnet high, 2026-12-13)
- **Verdict:** changes needed, for one finding: public link fields (résumé, contact, `links[].url`) accepted
  any scheme, including `javascript:` and `tel:`. Everything else met (about 90 schema probes; the mechanical
  commit changes no behaviour; Node imports the contract with no runner; `next build` accepts the `.ts`
  imports; every public field and derived value present; nothing internal leaked).
- **Minor:** ordering of tickets and shelves not enforced; anchors not checked for uniqueness; internal
  links inside rich text not checked. **Gap:** no site origin for canonical URLs and the sitemap anywhere.
- **Orchestrator decisions:** fix all of these in T5a (links https or `mailto:` only, never `tel:`, D-010);
  add `build.origin`, filled by the pipeline from a committed `config/site.json`, `https://example.com` until
  the owner chooses the domain, and refused by release mode while it's a placeholder. Commit history not
  rewritten (an import line lands one commit early; accepted).

### T5a · fixes and QA re-review (2026-12-13)
- **Fixes:** `9d6d8aa` (published/ and the sample only): public links `https://` or `mailto:` only;
  tickets, shelves and build logs (newest first, FR-WB-05) order-checked; anchors unique per page and no
  repeats within a list; prose links resolve against the document; `build.origin` with `absoluteUrl()`.
  Suite exit 0, 372 tests.
- **Re-review (fresh reviewer):** recommend merge. All six items resolved (about 150 probes in public and
  preview schemas); no regressions and no false rejections of plausible output. Two harmless nits.
- **Merged** as `de82e02` on the owner's standing approval for T5a (2026-12-13: "if you need to merge you
  can merge it and start the parallel processes don't wait for my approval"). This approval covers T5a only.

### T6 · hand-off (development agent, Sonnet high, 2026-12-13)
- **Status:** done · **Commit:** `21161f6` (3 commits on `3e1d05c`; only `src/app/` and `tests/unit/app/`).
- **Delivered:** data access (the only reader of `MYSPACE_DATA_FILE`, validated, no fixture fallback); the
  frame (skip link, banners, owner name, five tabs as `<Link prefetch={false}>`, résumé and contact links);
  per-page metadata and canonical URLs from `build.origin`; the plain rich-text renderer; all seven routes,
  the 404 (noindex) and the sitemap; the D-142 trigger on Home; photos only through `Photo` (one priority,
  the hero). Lint, format, typecheck and 426 tests pass; the sample build produces every page, `404.html` and
  `sitemap.xml`. The plain suite build fails on this branch until T5, as planned.
- **Proposals, orchestrator view:** a `robots.txt` with a Sitemap line → backlog for launch (M5);
  `noindex` for sample-data builds → not needed (staging is a Vercel preview, which gets `noindex`, and
  release mode refuses sample data).
- **Review:** on `21161f6` (review worktree removed afterwards).

### T6 · QA review (independent reviewer, Sonnet high, 2026-12-13)
- **Verdict:** recommend merge. Criteria 1–9 met: every page in static HTML, each page's slice found in its
  own HTML and no other section's data in any page or payload; anchors, links and headings checked across
  every file; one priority image; D-142 trigger checked in code, tests and a real browser; no phone numbers
  or emails; preview builds noindex. The plain build fails clearly without T5, with no fallback.
- **Findings:** (minor) `_shared/format.ts` imports types from outside `contract/published`; (minor) the
  404 copy appears in every page's payload (Next's root not-found boundary); nits on canonical slash, a
  double noindex, repeated link text and the résumé link's new tab; FR-GLB-11 focus and announcement not
  yet built.
- **Orchestrator decisions:** fix the type imports (with a source test), mark the Workbench tab on project
  pages and Beyond Work on trip pages, and fix the accessible names; accept the reversed prefetch order on
  the wire (calls stay in tab order), the 404 copy in payloads (revisit in M2), the Home-only trigger and the
  other nits. FR-GLB-11's focus and announcement → backlog for the milestone that builds Navigation.
- **Note:** the reviewer deleted `*.json`, `*.mjs` and `*.log` files in the shared scratchpad; no tracked
  files were affected.

### T6 · fixes and QA re-review (2026-12-13)
- **Fixes:** `7fb6bbc` (8 files in `src/app/` and `tests/unit/app/`): types only from the published entry
  point and the client-safe `addresses.ts`, with a source test; tabs current for section, project and trip
  pages; distinct accessible names. 432 tests; the sample build passes.
- **Re-review (fresh reviewer):** recommend merge. All three items resolved; the boundary test catches
  direct, relative, extensionless, re-export and dynamic imports; built HTML differs from `21161f6` only in
  the intended places. Nits: the boundary test misses side-effect imports and `require` (unused).

### T5 · hand-off (development agent, Sonnet high, 2026-12-13)
- **Status:** done · **Commit:** `9848e71` (4 commits on `3e1d05c`). Changes in `src/pipeline/`, `config/`,
  `fixtures/content/rules/` and the four script entries in `package.json`; `scripts/not-implemented.mjs`
  deleted.
- **Delivered:** the CLI (`node src/pipeline/cli.ts check|publish|verify`, no runner); `resolveSource()` for
  every context and phase, refusing CI overrides and failing closed; check (all 28 rules, errors block,
  warnings report, links never fetched in CI, phone detector with reviewed exceptions); resolve to the
  published shape (equal to T5a's sample); build (public in `out/`, preview in `.generated/preview/out`);
  verify (drafts, temp, phone, media copies, 404, release markers, weight warning). Cross-entry fixtures fixed
  so each set triggers only its rule. `suite` now ends with `publish`. 581 tests; suite exit 0; guard passes.
- **Proposal:** tighten the content-side link schema (it accepts any scheme; the pipeline reports the gap as
  LINK-URL-SYNTAX) in a small contract follow-up.
- **Review:** on `9848e71` (interrupted by a usage limit, resumed; review worktree removed afterwards).

### T5 · QA review (independent reviewer, Sonnet high, 2026-12-13)
- **Verdict:** changes needed, for two privacy findings (D-010). Everything else met: every D-151 row in both
  phases, CI overrides refused, main in pre-content builds nothing, release mode refuses fixtures and
  placeholders; all rule fixtures trigger only their rule (coverage test mutation-tested); resolve output
  equals the sample; public and preview never mix; verify catches every seeded violation.
- **Trial integration with T6 (`7fb6bbc`):** suite exit 0, 641 tests; publish builds every page, `404.html`
  and the sitemap; verify clean; the banner on every page; no false phone positives. Merging T5 then T6
  keeps the PCR suite green.
- **Findings:** (major) the phone detector misses numbers written with invisible characters, non-ASCII
  digits, some separators, glued letters or split by markup; (major) some messages print the full number
  (LINK-URL-SYNTAX, LIST-NOT-IN-LIST); (minor) exceptions mask substrings; a failed verify leaves `out/`;
  photo URLs only checked at verify; symlink handling; three warning fixtures not run as sets; (nits) CI
  detection should fail closed; an empty `content/` passes the checks context in the content phase.
- **Orchestrator decision:** fix all of them in T5 before merge (normalise before matching, scan visible
  text in verify, redact numbers in every message, whole-candidate exceptions, and the minor items).

### T5 · fixes and QA re-review (2026-12-13)
- **Fixes:** `3840dcc`, `7ad20e1`, `7150821`, `443b8a5`: text normalised before matching (entities, escapes,
  NFKC, invisible characters, every digit script), wider separators (a comma counts only without a following
  space, so prose year lists pass), glued-letter boundaries, visible-text scan in verify, phone-scheme links
  always blocked; central redaction; whole-candidate exceptions; failed verify clears outputs; photo URLs
  checked early; symlinks fail closed; warning fixtures as sets; CI detection fails closed; empty `content/`
  fails in the content phase; `.generated/**` ignored by ESLint (one line in T1's file, orchestrator-approved).
  636 tests; suite exit 0.
- **Re-review (fresh reviewer):** changes needed. Every fix resolved (about 250 probes, no number in any
  output). But the trial with T6 fails: an untitled build-log entry renders its date twice and verify reads
  the two dates as one 14-digit number. Also: random chunk names can look phone-like (rare, flaky); some
  invisible characters outside `\p{Cf}` aren't stripped. Accepted gap: a number written with comma and space
  (`98765, 43210`); accidental pastes don't take that form.
- **Orchestrator decision:** fix all three in T5 (ISO dates and block tags as hard boundaries, asset URLs
  dropped before scanning, the extra invisible characters), and T5 re-runs the T6 trial itself.

### T5 · final fix and QA re-review (2026-12-13)
- **Fix:** `d816140` (`phone.ts`, `verify.ts` and their tests): complete ISO dates are hard boundaries; block
  tags are hard breaks in verify's visible text (inline tags still join); asset URLs and the build ID skipped;
  more invisible characters stripped. Suite exit 0, 641 tests; the T5 + T6 trial passes (701 tests, verify
  clean).
- **Re-review (fresh reviewer):** recommend merge. All four items resolved; 224-probe evasion matrix caught
  (one invalid probe); no leaks in about 20 runs; trial with T6 plus added date cases clean, and a planted
  number blocks publish. Accepted, recorded for the owner: a number split across separate blocks (list
  items, paragraphs, cells) isn't joined by either stage; comma-and-space numbers aren't caught. Minor
  hardening for later: the asset skip in verify allows a query or fragment after a static file name; a few
  rare invisible characters remain.

## Proposals
*(none yet)*

## Conflicts
*(none)*

## Integration and verification
- **After T1 (2026-12-13):** merge commit `3828c41`. Clean `npm ci` and `npm run suite` on the PCR branch:
  exit 0; `out/index.html` and `out/404.html` built; working tree clean; no `AGENTS.md`.

- **After T4 (2026-12-13):** merge commit `56632cf`. Clean `npm ci` and `npm run suite` on the PCR branch:
  exit 0, 142 tests; the guard passes on the real workflows; working tree clean.

- **After T2 (2026-12-13):** merge commit `01cd500`. Clean `npm ci` and `npm run suite` on the PCR branch:
  exit 0, 14 test files, 274 tests; the guard passes; working tree clean.

- **After T3 (2026-12-13):** merge commit `befd285`. Clean `npm ci` and `npm run suite` on the PCR branch:
  exit 0, 17 test files, 317 tests; the guard passes; working tree clean.

- **After T5a (2026-12-13):** merge commit `de82e02`. Clean `npm ci` and `npm run suite` on the PCR branch:
  exit 0, 22 test files, 372 tests; the guard passes; working tree clean. T5 and T6 started from here.

- **After T5 (2026-12-13):** merge commit `f4267f2`. Clean `npm ci` and `npm run suite` (now ending with
  `publish`): exit 0, 29 test files, 641 tests; verify 0 errors, 0 warnings; the guard passes.
- **After T6 (2026-12-13):** merge commit `18cc60c`. Clean `npm ci` and `npm run suite`: exit 0, 35 test
  files, 701 tests; publish builds every sample page, `404.html` and `sitemap.xml` with the real app; verify
  0 errors, 0 warnings; Home's first visit about 185 kB compressed; the guard passes; working tree clean.
- **After T7 (2026-12-13):** merge commit `675b1ad`. Clean `npm ci` and `npm run suite`: exit 0 in 191 s;
  37 test files, 747 unit tests; dependency check clean (162 modules); the credential guard passes; publish
  0 errors, 0 warnings; e2e and axe 191 passed, 1 conditional skip; weight report 2 passed; Lighthouse
  assertions pass. Working tree clean; no test process left running. All seven tasks (and T5a) are merged.
- **After T8 (2026-12-14):** merge commit `47be88f`. Clean `npm ci` and `npm run suite`: exit 0 in 191 s; 38 test
  files, 893 unit tests; dependency check clean (163 modules); the guard passes; publish 0 errors, 0 warnings; e2e
  and axe 191 passed, 1 conditional skip; weight report and Lighthouse pass. Working tree clean.

**Backlog (not blocking):** an env allowlist for the deploy job's steps (closes `BASH_FUNC_*`) and combined short flags such as `-yt` in the guard (before Phase D); guard coverage for `with:` inputs (e.g. `actions/github-script`), capitalised workflow keys, `container:` on the deploy job and YAML merge keys (none used today); T7's `src/` proposals (Home canonical vs sitemap trailing slash; two robots metas on the 404; the SAMPLE DATA banner outside a landmark; §6 counts a refused script as 0 B); tighten the axe allowlists (T7 follow-up, or with M2 styles); clean up temp folders left by T5/T6 unit tests; add the two optional dependency rules when the design system grows; tighten verify's asset-URL skip (no query or fragment after a static name) and strip the remaining rare invisible characters (T5 follow-up); tighten the content-side link schema to safe schemes (contract follow-up); FR-GLB-11 focus moves and page announcements (Navigation, M2/M3); `robots.txt` with a Sitemap line (launch); T2's minor re-review items 2–6 (a small contract follow-up); lock down `environment:` on `deploy-staging` and `env` overrides on its re-check
step; an optional `guard:workflows` npm script (T7).

**Owner decisions recorded here:**
- 2026-12-14: **The résumé Gmail address may be public.** It appears in the locked prototype
  (`docs/design/reference/prototype-v1.html`, `_handoff/prototype/v1.html`), now in the public repository. The owner:
  "Gmail is fine public". This also settles the STATUS owner item "Email to publish": the résumé Gmail (for the
  primary session's STATUS refresh).
- 2026-12-14: **Repository made public by the owner** ("now repo is public … we will make it private when we have
  private info"). This conflicts with D-150, which lists "the repository remains private" as a compensating control for
  the repository-level staging token. **Open, for the owner:** confirm a new decision that supersedes that part of
  D-150 (proposed D-153, below), or make the repository private again. **Resolved 2026-12-14:** the owner chose "Confirm D-153"; D-153 is in `docs/decisions.md` and D-150 is marked partly superseded.
  D-153 as confirmed: the repository is public until real private content is ready. While public, no
  personal or confidential information is committed (history stays public even after it goes private); it goes
  private before any such content is added, at the latest before M4. The staging token's compensating controls
  become the guard, `.github/` review, write access limited to the owner, Vercel Deployment Protection, and the fact
  that workflows triggered from forks get no secrets.
- 2026-12-14 (whole-PCR review): **M1 plan §4.2 step 4 waived.** GitHub only offers a manual run for a workflow
  on the default branch, so `content-build` first runs on the push to `develop` in Phase D. The owner chose
  "First run at Phase D". The PCR push still runs `checks.yml`.
- 2026-12-14 (whole-PCR review): **CI hardening before the first push** as a small task, T8 (owner: "Fix before
  push"): telemetry off, guard rules for script injection and the deploy job's `environment:` and `env`, the
  token only as an environment variable, a neutral sample origin in tests.
- 2026-12-13 (T7): Playwright's Chromium downloaded locally on the owner's approval ("ok download"): Chrome for Testing 160.0.8195.19, its headless shell and FFmpeg from cdn.playwright.dev into `~/Library/Caches/ms-playwright` (about 250 MB downloaded, 590 MB unpacked).
- 2026-12-13: keep TypeScript 6.0.3 and ESLint 9.39.5 until eslint-config-next supports newer majors.
- 2026-12-13: development and QA agents run on Sonnet at high effort.
- 2026-12-13 (T4 merge): the basic header set (no CSP yet; to design with the real pages), the `ubuntu-24.04`
  runner pin, no npm cache in CI, the strict guard kept, and the stable staging address decided in Phase D.
- 2026-12-13 (T2 authoring choices): keep the `:::build-log` format with its YAML fields section; keep the
  `temp:` list of field names; alt text required on **published** photos only (§7, relaxing T2's draft rule);
  enforce ticket IDs as `ticket-NN` matching the ticket's number (`sample-ticket-NN` in fixtures).
### T7 · hand-off (2026-12-13)
- **Commits:** `8ac55d7` test server, `2035cac` dependency check, `277232d` e2e, content-only and axe,
  `3c2d6dd` NFR-PERF-02 measurement and Lighthouse config, `d14819f` wiring (5 commits on `7aaf71e`).
- **Scope:** owned paths only, plus `tests/unit/ci/workflows.test.ts` (T4's test), updated because the brief's
  Chromium install step changes the expected `checks.yml` steps. No `src/`, `docs/`, dependency or lockfile
  changes.
- **Suite:** lint, format, typecheck, 747 unit tests, guard (dependency check + credential guard), publish,
  e2e and axe (191 passed, 1 conditional skip), weight report and Lighthouse (27 runs). Exit 0, about 3 min.
- **NFR-PERF-02 (advisory):** Home first visit about 152.6 kB at 390 px and 1366 px, images stubbed.
- **Lighthouse:** LCP at most 756 ms, CLS 0, TBT 0 on 9 pages; no uploads.
- **Allowlisted in axe:** `target-size` on unstyled links (remove in M2); `region` for the SAMPLE DATA banner.
- **Proposals for `src/` (not fixed):** Home canonical vs sitemap trailing slash; two robots metas on the 404;
  the banner outside a landmark; how §6 counts a refused script.
- **Phase D:** HTTP/2 and real compression on Vercel, real photo URLs, the suite on GitHub's runner.

### T7 · QA review (2026-12-13)
- **Verdict:** recommend merge. No major findings.
- **Checked:** clean `npm ci` and the suite twice (exit 0, about 3 min); e2e three more times and the weight
  report twice, with no flakes; 22 dependency-rule mutations and 15 app mutations in a scratch copy (all caught
  except a 404 robots change that has no effect, since Next adds it anyway); Lighthouse fails a 1.5 s blocking
  script; §6 measurement read line by line and conforms; no uploads, no downloads, no external network.
- **Minor, for the backlog:** the axe allowlists are narrow in practice but looser in code (tighten the link
  match and tie `region` to the banner); the local server reuses T4's Vercel config, so a wrong config would
  only show on staging; §6 counts a refused script as 0 B; weight and Lighthouse exclude real photos
  (re-measure on staging); CI retries could hide a flaky timing test; T5/T6 unit tests leave temp folders behind;
  two optional dependency rules (new modules importing the App; App reaching into design-system internals).
- **Phase D additions:** `/404` status on Vercel; the content-only "added entries" test on GitHub's Linux runner
  (the most likely to need a tweak).
- **Nit:** commit `2035cac` cites D-143; the rules belong to D-094 and D-146 (message only).

### Whole-PCR · QA review (2026-12-14)
- **Commit:** `4c9b1cb` vs `develop` `807350f` (74 commits, 8 `--no-ff` merges, all with the attribution line).
- **Verdict:** ready to push for CI; no blockers, no contradictions with Confirmed decisions or approved specs.
- **Checked:** clean `npm ci` and the full suite (exit 0, about 3 min); a clean-room run with GitHub's CI
  variables set (exit 0); release-mode probes (placeholder origin refused, fixture IDs blocked, pre-content on
  `main` builds nothing); `.github/`, `vercel.json` and `scripts/ci/` line by line (SHA pins, minimal
  permissions, no `id-token`, the token only in `deploy-staging`, no script injection today); privacy grep
  clean; no stray files.
- **Findings:**
  1. (Major, owner) M1 plan §4.2 step 4, running `content-build` on the PCR branch by manual dispatch, likely
     can't be done: GitHub only offers "Run workflow" for a workflow file on the default branch (`main`).
  2. (Minor) Next.js sends anonymous telemetry from `next build` by default, including in CI.
  3. (Minor) The credential guard has no rule against script injection (`${{ github.head_ref }}` or inputs in
     `run:`); none exists today.
  4. (Minor) Backlog: `environment:` and the re-check step's `env` on `deploy-staging` are unconstrained.
  5. (Minor) T7's `src/` proposals aren't in the Backlog yet.
  6. (Minor) The deploy passes the token as `--token` on the command line; the `VERCEL_TOKEN` variable alone
     avoids that.
  7. (Nit) Two tests use a personal-looking domain as a sample origin; use a neutral invented host.
  8. (Nits) Deploys may land out of order (rare); Actions minutes; `.generated/` not named in `.prettierignore`.
- **Doc updates to propose after M1** (primary session, owner approval): Node running TypeScript directly; the
  data-file interface and `MYSPACE_*` refusal; phone-check and verify rules; T2's authoring choices; CI details
  (runner pin, no cache, headers without CSP, why `build-output.mjs`); the test server and measurements;
  `setup.md` notes on "Run workflow" and allowed actions.

### T8 · hand-off (2026-12-14)
- **Commits:** `471ee60` (telemetry, test origin, `.prettierignore`), `6c4d8af` (guard rules, deploy token,
  workflow env); 2 commits on `878da63`. In scope; no dependency or lockfile changes.
- **Suite:** exit 0 in about 3 min; 38 files, 831 unit tests; e2e and Lighthouse pass; the guard passes.
- **Done:** `NEXT_TELEMETRY_DISABLED=1` in the pipeline's `next build` and in both workflows; the token reaches the
  Vercel CLI only as `VERCEL_TOKEN`; new guard rules: expressions in `run:` limited to safe contexts plus the one
  known constant expression; no `environment:` on any job; no `GITHUB_*`, `RUNNER_*` or re-check variables in the
  deploy job's env, and no env at all on the re-check step; the token's env name fixed and no `--token`.
- **Test origin:** `https://sample-owner.org` (invented; `example.org` and `.test` are refused as placeholders by
  release mode, so the "real origin" tests need a non-reserved host). Only a string; no request is made.
- **Proposals:** check `defaults.run.shell`; cover `actions/github-script` if it's ever used.
- **Phase D:** the pinned Vercel CLI reads `VERCEL_TOKEN` with no `--token`.

### T8 · QA review (2026-12-14)
- **Verdict:** recommend merge; every acceptance item met; no regressions (two T4 seeds re-anchored, same
  assertions). About 70 bypass attempts and 16 mutants: 14 killed, 2 equivalent.
- **Found:** (1) a `}}` inside a quoted string ends the expression scan early, so
  `${{ format('}}', github.head_ref) }}` passes; (2) `defaults.run.shell` and `BASH_ENV`/`ENV`/`PATH` at workflow
  or job level could defeat the re-check, which is wider than the rule covers; (3) the test origin is a domain
  someone could register, and `.internal` is reserved and accepted by release mode; (4) the short `-t` token flag
  isn't caught; (5) a comment nit; (6) `with:` inputs such as `actions/github-script`, capitalised keys,
  `container:` and merge keys aren't covered (none used).
- **Orchestrator decision (implementation level, within the owner's "fix before push"):** fix 1–5 in T8 now, then
  re-review; log 6 in the Backlog.

### T8 · fix and QA re-review (2026-12-14)
- **Fix:** `136d079`: quote-aware expression scan; `defaults:` and shell-changing variables refused around the deploy
  job; `--token` and `-t` refused in any deploy step; test origin `https://sample-owner.internal`; comment reworded.
  893 unit tests; suite exit 0; the guard passes.
- **Re-review (fresh reviewer):** recommend merge. All five fixes resolved; about 95 probes; 26 mutants, all killed;
  no test weakened; no current step wrongly refused (`-t` would refuse e.g. `ls -t` in a deploy step, acceptable).
- **Optional hardening for the backlog:** limit deploy step env to an allowlist (`VERCEL_TOKEN`, `VERCEL_ORG_ID`,
  `VERCEL_PROJECT_ID`), which also closes `BASH_FUNC_*`; combined short flags such as `-yt` aren't matched. Both sit
  behind the accepted D-150 residual risk (anyone who can edit a workflow can edit the guard).

