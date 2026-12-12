# Status board

> **Status:** Live · **Last updated:** 2026-12-12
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

Updated by the primary session at the end of its working sessions (D-130). Keep it short: details belong in the linked docs.

## Now
- **Phase:** Planning complete (M0). **No code until the owner gives the go-ahead for M1** (D-011).
- **Current step:** none. Next is M1 (Foundations), on the owner's explicit go-ahead. See [process/roadmap.md](process/roadmap.md).
- **Version control:** private local repository, `main` and `develop`. No remote yet (set up in M1). Every change goes through a branch and an owner-approved merge. See [process/workflow.md](process/workflow.md).
- **v1 scope:** fully static, 5 tabs, real content only. See [product/scope-and-releases.md](product/scope-and-releases.md).
- **v1 requirements:** 32 functional, 18 non-functional. See [product/requirements.md](product/requirements.md).
- **Content contract:** 8 entry types, 11 blocks. See [product/content-model.md](product/content-model.md).
- **Architecture:** pre-rendered static pages with navigation in the browser (D-136), content worked out at publish, real 404s. See [architecture/overview.md](architecture/overview.md).
- **Design system:** two token layers, AA-checked colours, mess levels, motion rules; 1 MB is now an optimisation target (D-082). See [design/design-system.md](design/design-system.md).
- **Modules:** five parts with one-way dependencies; one owner per piece of state; registry and presenters; automated guardrails. See [architecture/modules.md](architecture/modules.md).
- **Roadmap:** M0 planning → M1 foundations → M2 design system and frame → M3 sections → M4 real content → M5 v1 launch. See [process/roadmap.md](process/roadmap.md).
- **Technology:** TypeScript + Next.js static export, SCSS Modules, Markdown + Zod, sharp + exifr, Vercel Hobby (conditions apply), GitHub + Actions, originals in private Google Drive, npm. No analytics in v1. See [tech/evaluation.md](tech/evaluation.md).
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
- **Q-4:** Video hosting for Films (Polish & media, a later release) wasn't decided in Step 10, though [product/scope-and-releases.md](product/scope-and-releases.md) lists "the video hosting decision (Step 10)" as a prerequisite. When should it be decided? Not needed for v1. (Owner)

## Deferred
- **Analytics** (D-039), deferred by D-147 to the post-launch review. Must meet NFR-PRIV-01 as written.
- Later releases are ordered in D-112 (roadmap.md §4) and reviewed after launch.

## Next actions
1. Owner decides when to start M1 (D-011). Before or during M1, the owner creates the GitHub, Vercel and Google Cloud accounts and the project, confirms Vercel Hobby eligibility, and shares the originals folder with the read-only service account (roadmap.md §1).
2. M1 runs the verification list in [tech/evaluation.md](tech/evaluation.md) §14.
3. Owner verifies `docs/` against `_handoff/` and approves removing `_handoff/` (Q-1).

## Waiting on the owner (real content)
- [x] Corrections to prototype v1, or "lock it" as the reference design. *Locked as-is, 2026-12-10 (D-012).*
- [ ] LeetCode username (guessed `Ryuga8150`)
- [ ] Email to publish (résumé Gmail vs a dedicated address)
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
