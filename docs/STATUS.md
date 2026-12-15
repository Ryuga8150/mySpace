# Status board

> **Status:** Live · **Last updated:** 2026-12-15
>
> **Change notes**
> - 2026-12-11: Created in Step 0. Waiting-on-owner list and known issue moved from `_handoff/04-open-items-and-next.md`.
> - 2026-12-11: Step 2 approved (D-023 to D-034). Current step is now Step 3. Deferred list cleared. Résumé link added to the owner list.
> - 2026-12-12: Step 3 approved (D-035 to D-046). Current step is now Step 4.
> - 2026-12-12: Step 4 approved (D-047 to D-058). Current step is now Step 5. Added the Step 8 open item about originals.
> - 2026-12-12: Step 5 approved (D-059 to D-069). Current step is now Step 6. Recorded what's deferred to Step 10.
> - 2026-12-12: Step 6 approved (D-070 to D-083). Current step is now Step 7. Added Q-3 (inactive tab contrast).
> - 2026-12-12: Q-3 answered: inactive tabs fade only their background (D-084).
> - 2026-12-12: Step 7 approved (D-085 to D-098). Current step is now Step 8. Block count corrected to 11.
> - 2026-12-12: Step 8 approved (D-099 to D-121). Current step is now Step 9, with a narrower scope. Q-2 resolved. Version control started (bootstrap commit on `main`, `develop` created).
> - 2026-12-12: Step 9 approved (D-122 to D-133). Current step is now Step 10.
> - 2026-12-12: Step 10 approved (D-134 to D-149). Planning complete (M0). M1 waits for the owner's go-ahead. Added Q-4 (video hosting). Step 10 deferrals cleared.
> - 2026-12-13: M1 started (owner's go-ahead). M1 plan approved; D-150–D-152 confirmed (GitHub Free credentials, content sources before real content, external media). Phase A (docs) in progress on `docs/m1_setup`. Technology line updated, Q-4 narrowed to the video provider, next actions rewritten.
> - 2026-12-14: M1 Phase C done: `PCR-m1_foundations` (T1–T8, T5a) merged into `develop` (`172457f`); `checks.yml` green on GitHub. D-153 added (public repository until private content is ready). Email-to-publish settled (résumé Gmail). Next: Phase D (staging).
> - 2026-12-14: STATUS refresh merged (`01a1893`). D-154 (owner-confirmed): staging and the Vercel setup deferred to M5; M1 is verified locally. Next actions rewritten.
> - 2026-12-14: `develop` pushed (`82033a5`), both workflows green with the deploy skipped. Local part of the M1 verification list passed ([process/m1-verification.md](process/m1-verification.md)). Next: Phase E.
> - 2026-12-14: M1 done: baseline merged into `main` (`79fb0bd`) and pushed with `develop`; all GitHub runs green. Next: M2 planning. Roadmap reviewed (M1 end).
> - 2026-12-15: M2 plan (Revision 3) approved; D-155–D-157 confirmed (component folders, M2/M3 component boundary, visibility at v1 with the commit boundary). Phase A on `docs/m2_setup`. Next actions rewritten.

Updated by the primary session at the end of its working sessions (D-130). Keep it short: details belong in the linked docs.

## Now
- **Phase:** **M2 started.** The M2 plan (Revision 3) was approved on 2026-12-15, with D-155–D-157. Phase A (docs) is
  on `docs/m2_setup`; the PCR `PCR-m2_design_system` (T1–T7) starts after Phase A is merged and on a separate
  go-ahead. M1 is done (baseline `79fb0bd` on `main`; records:
  [process/pcr/PCR-m1_foundations.md](process/pcr/PCR-m1_foundations.md),
  [process/m1-verification.md](process/m1-verification.md)).
- **What exists:** the content contract and templates, the publish pipeline (check → resolve → build → verify),
  the unstyled site skeleton built from sample fixtures under a SAMPLE DATA banner, CI workflows with the
  credential guard, and the guardrails (dependency check, browser, accessibility, page-weight and Lighthouse checks).
- **Version control:** GitHub Free, repository **public**; visibility is decided at the v1 release stage (D-157).
  Only content approved for publication is committed; never private contact details, secrets, confidential
  employer information or unpublished private material (D-157). On `origin`:
  `main` (`79fb0bd`, the M1 baseline), `develop`, `docs/m1_setup` and `PCR-m1_foundations`. Every change goes through a
  branch and an owner-approved merge. See [process/workflow.md](process/workflow.md).
- **v1 scope:** fully static, 5 tabs, real content only. See [product/scope-and-releases.md](product/scope-and-releases.md).
- **v1 requirements:** 32 functional, 18 non-functional. See [product/requirements.md](product/requirements.md).
- **Content contract:** 8 entry types, 11 blocks. See [product/content-model.md](product/content-model.md).
- **Architecture:** pre-rendered static pages with navigation in the browser (D-136), content worked out at publish, real 404s. See [architecture/overview.md](architecture/overview.md).
- **Design system:** two token layers, AA-checked colours, mess levels, motion rules; 1 MB is an optimisation target (D-082). See [design/design-system.md](design/design-system.md).
- **Modules:** five parts with one-way dependencies, enforced by the dependency check. See [architecture/modules.md](architecture/modules.md).
- **Roadmap:** M0 planning → M1 foundations → M2 design system and frame → M3 sections → M4 real content → M5 v1 launch. See [process/roadmap.md](process/roadmap.md).
- **Technology:** TypeScript + Next.js static export, SCSS Modules, Markdown + Zod, Vercel Hobby (conditions apply), GitHub Free + Actions (one staging token, D-150, D-153; Vercel set up at M5, D-154), npm, Node 26. Photos are external HTTPS URLs, never downloaded or processed (D-152). No analytics in v1; Next.js telemetry off. See [tech/evaluation.md](tech/evaluation.md).
- **Collaboration:** roles as hats, tiered context, fixed briefs and hand-offs, independent review, one editor for canonical docs (the primary session), owner decides every conflict. See [process/collaboration.md](process/collaboration.md).
- **Still pending from Step 0:** the owner checks the move from `_handoff/` and approves deleting it.

## Planning gates (D-016)
| # | Step | Status | Output |
|---|---|---|---|
| 0 | Shared documentation architecture | Done (`_handoff/` deletion awaits owner check) | This `docs/` structure, `CLAUDE.md` |
| 1 | Lock reference design | Done | D-012 |
| 2 | Scope and releases (includes dashboard timing) | Done | [product/scope-and-releases.md](product/scope-and-releases.md) |
| 3 | Functional and non-functional requirements | Done | [product/requirements.md](product/requirements.md) |
| 4 | Content model and authoring architecture | Done | [product/content-model.md](product/content-model.md) |
| 5 | Application architecture | Done | [architecture/overview.md](architecture/overview.md) |
| 6 | Design system architecture | Done | [design/design-system.md](design/design-system.md) |
| 7 | Component and module organisation | Done | [architecture/modules.md](architecture/modules.md) |
| 8 | Process, Git workflow, Definition of Done, roadmap | Done | [process/workflow.md](process/workflow.md), [process/roadmap.md](process/roadmap.md) |
| 9 | Multi-conversation collaboration | Done | [process/collaboration.md](process/collaboration.md) |
| 10 | Technology evaluation and selection | Done | [tech/evaluation.md](tech/evaluation.md) |

Real copy runs alongside as an owner task. It blocks content milestones only.

## Open questions
- **Q-1:** Has the `_handoff/` → `docs/` move been verified, and may `_handoff/` be removed? It's now in Git history, so removal is recoverable. Removal goes on a `chore/retire_handoff` branch (D-102). (Owner)
- **Q-4:** Which video provider for Films (Polish & media, a later release)? D-152 settled that video is hosted externally; the provider, and its list of supported embed formats, is still open. Not needed for v1. (Owner)

## Deferred
- **Analytics** (D-039), deferred by D-147 to the post-launch review. Must meet NFR-PRIV-01 as written.
- Later releases are ordered in D-112 (roadmap.md §4) and reviewed after launch.

## Next actions
1. **Owner review** of Phase A on `docs/m2_setup` (D-155–D-157, modules.md §16, roadmap, STATUS), then approval to
   merge it into `develop`.
2. **Owner:** make `main` GitHub's default branch (Settings › General › Default branch), if not done yet.
3. **M2 Phase B:** a separate go-ahead to open `PCR-m2_design_system` and start T1 (component folders). Every task
   merge, the PCR merge, each push and the `main` baseline each need their own approval. The font install in T2
   needs its own approval too.
4. **M1 documentation follow-ups:** seven proposals, for the owner to approve, change or drop one by one; none
   blocks M2 (listed in the approved M2 plan, §9).
5. Owner verifies `docs/` against `_handoff/` and approves removing `_handoff/` (Q-1). The owner approves removing
   the `PCR-m1_foundations` worktree (the branch is kept, D-117).
6. **At M5 (D-154):** the Vercel setup in [process/setup.md](process/setup.md) §2–§3, then the Vercel part of the
   M1 verification list on staging, before the release gate.
7. **At the v1 release stage (D-157):** the owner decides repository visibility.

## Waiting on the owner (real content)
- [x] Corrections to prototype v1, or "lock it" as the reference design. *Locked as-is, 2026-12-10 (D-012).*
- [ ] LeetCode username (guessed `Ryuga8150`)
- [x] Email to publish. *The résumé Gmail, 2026-12-14 (it's already public in the prototype).*
- [ ] Public Google Drive link (no sign-in needed) to the **phone-free** résumé PDF (D-029)
- [ ] Real repo and demo links per project
- [ ] Real ION case-study details (kept confidential: relative metrics only)
- [ ] What was actually added to Plura / The Wild Oasis / Natours beyond the course
- [ ] B.Tech start year (assumed 2021), Salesqueen end date (assumed Dec 2024)
- [ ] Trip months, cities, field notes; real photos and films
- [ ] Real experiments and graveyard projects (Daybook and Streakbot are stand-ins)
- [ ] Food, badminton and "Now" details
- [ ] Candid photo of the owner for the hero

## Known issues
- An early concept widget ("scrapbook_visual_concepts") showed a stray literal `${''}`. It isn't present
  in v1.
