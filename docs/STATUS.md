# Status board

> **Status:** Live · **Last updated:** 2026-12-20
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
> - 2026-12-20: M2 done: `PCR-m2_design_system` (T1–T7, with T1b, T4b and T5b) merged into `develop` (`28c219e`) and pushed; baseline merged into `main` (`ce06c00`) and pushed; all GitHub runs green. Roadmap reviewed (M2 end). Next: M3 planning. Next actions rewritten.
> - 2026-12-20: M3 plan (Revision 3) approved; D-158–D-163 confirmed (waves, presenters per representation, fixtures, entry expansion, ownership ledger, torn map in tidy mode). Phase A on `docs/m3_setup`. `develop` on `origin` corrected to `9fbaee6`. Next actions rewritten.

Updated by the primary session at the end of its working sessions (D-130). Keep it short: details belong in the linked docs.

## Now
- **Phase:** **M3 planned** on 2026-12-20. M2 is done (baseline `ce06c00` on `main`; record:
  [process/pcr/PCR-m2_design_system.md](process/pcr/PCR-m2_design_system.md)). The M3 plan (Revision 3) is approved
  and D-158–D-163 are confirmed. **Now: Phase A** (`docs/m3_setup`). Then the G1 groundwork branch, then wave 1:
  Workbench and Beyond Work side by side (D-158). Each step starts on its own go-ahead.
- **What exists:** everything from M1, plus the M2 design system (tokens, self-hosted fonts, base styles, the
  primitives, scrap pieces and seeded placement, settling and the page fade, tidy mode), app state, the styled frame
  (index-card tabs, tidy toggle, résumé link, footer with the IST clock and postmark, styled 404, console note),
  D-062 navigation (focus, a polite announcement, anchored entries, scroll per history step, one canonical form), and
  the five section shells, all built from sample fixtures under the SAMPLE DATA banner. Section bodies are still the
  plain M1 content until M3.
- **Version control:** GitHub Free, repository **public**; visibility is decided at the v1 release stage (D-157).
  Only content approved for publication is committed; never private contact details, secrets, confidential
  employer information or unpublished private material (D-157). On `origin`: `main` (`ce06c00`, the M2 baseline),
  `develop` (`9fbaee6`), `docs/m1_setup` and `PCR-m1_foundations`. The M2 task branches and `PCR-m2_design_system`
  are kept locally (D-117). Every change goes through a branch and an owner-approved merge. See
  [process/workflow.md](process/workflow.md).
- **v1 scope:** fully static, 5 tabs, real content only. See [product/scope-and-releases.md](product/scope-and-releases.md).
- **v1 requirements:** 32 functional, 18 non-functional. See [product/requirements.md](product/requirements.md).
- **Content contract:** 8 entry types, 11 blocks. See [product/content-model.md](product/content-model.md).
- **Architecture:** pre-rendered static pages with navigation in the browser (D-136), content worked out at publish, real 404s. See [architecture/overview.md](architecture/overview.md).
- **Design system:** two token layers, AA-checked colours, mess levels, motion rules; 1 MB is an optimisation target (D-082). See [design/design-system.md](design/design-system.md).
- **Modules:** five parts with one-way dependencies, enforced by the dependency check. See [architecture/modules.md](architecture/modules.md).
- **Roadmap:** M0 planning → M1 foundations → M2 design system and frame → M3 sections (three waves, D-158) → M4 real content → M5 v1 launch. See [process/roadmap.md](process/roadmap.md).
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
1. **Owner:** approve merging `docs/m3_setup` (D-158–D-163 and the docs that follow them) into `develop`, then its
   push.
2. **G1 · M3 groundwork** (direct branch `feature/m3_groundwork`, on the owner's go-ahead): the presenter, registry
   and Behaviours dependency rules; `npm run fixtures:published` and per-type test builders; splitting the shared page
   tests; the baseline wave-1 fixtures. No visual change (D-159, D-160).
3. **Wave 1** (D-158), once G1 is merged: `PCR-m3_workbench` (W1–W5) and `PCR-m3_beyond_work` (B1–B6) side by side,
   with the ownership ledger (D-162). Each PCR, task merge, sync merge and push needs its own approval.
4. **Proposals waiting for the owner** (none blocks M3, all listed in the M2 PCR record; each runs as a direct branch
   between waves):
   - the M2 doc proposals (modules.md §5, §7, §8, §10, §16; design-system §3.1, §10; content-model §7; tech/evaluation.md;
     the storage inventory), including where the section header lives (`_frame/` or `_shared/`);
   - three gaps the phone check already had before M2 (a number split by `<br>`, inside an HTML comment, or across two
     inline data chunks);
   - the temp folders the pipeline unit tests leave behind;
   - the seven M1 documentation follow-ups.
5. **Owner:** make `main` GitHub's default branch (Settings › General › Default branch), if not done yet.
6. Owner verifies `docs/` against `_handoff/` and approves removing `_handoff/` (Q-1). The owner approves removing the
   `PCR-m1_foundations` and `PCR-m2_design_system` worktrees (the branches are kept, D-117).
7. **At M5 (D-154):** the Vercel setup in [process/setup.md](process/setup.md) §2–§3, then the Vercel part of the
   M1 verification list on staging, before the release gate. Re-check how Vercel serves the 404.
8. **At the v1 release stage (D-157):** the owner decides repository visibility.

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
