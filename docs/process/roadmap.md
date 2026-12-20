# Roadmap

> **Status:** Approved · **Planning step:** 8 · **Last updated:** 2026-12-20
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 8 was approved (D-110 to D-114).
> - 2026-12-12: Step 10 (D-143 to D-147): M0 complete; M1's exit conditions use the chosen tools and include the M1 verification list; owner tasks for M1 added; analytics added to the post-launch review.
> - 2026-12-13: M1 (D-150 to D-152): M1's exit condition has no Drive or federation, and staging shows the skeleton built from sample fixtures; owner tasks are GitHub and Vercel only; M4 includes the content-phase switch (D-151).
> - 2026-12-14: D-154: staging and the Vercel setup move to M5. M1 and M2 are checked locally; M5's exit adds the Vercel part of the M1 verification list; the Vercel owner tasks move to M5.
> - 2026-12-14: M1 done (baseline `79fb0bd` on `main`). Roadmap review at the end of M1: the only change was D-154 (staging and the Vercel checks moved to M5); the order M2 → M5 still holds; next is M2.
> - 2026-12-15: M2 plan approved. D-156: M2 builds the foundation and frame components; M3 builds the entry components in the section that first uses them.
> - 2026-12-20: M2 done (baseline `ce06c00` on `main`). Roadmap review at the end of M2: no milestone changes; the order M3 → M5 and the M3 section order (D-111) still hold; next is M3 planning, starting with Workbench and the project pages.
> - 2026-12-20: M3 plan (Revision 3) approved. D-158: M3's section PCRs run in three waves (partly supersedes D-111's sequence); §1's M3 row and §2 updated.

The order of work from planning to v1 and beyond. Milestones are ordered by **dependency**, with exit
conditions and **no dates**: the one-month timeline is an aspiration, not a deadline (D-014). How each
change is made is in [workflow.md](workflow.md).

## 1. v1 milestones (D-110)
| # | Milestone | Delivered as | Exit condition |
|---|---|---|---|
| **M0** | Planning done | `docs/` direct branches | Steps 9 and 10 approved. **Done** once the Step 10 docs merge. |
| **M1** | Foundations | PCR | **Done** 2026-12-14 (baseline `79fb0bd`). **Starts only on the owner's explicit go-ahead (D-011)** · GitHub repository with auto-delete off (D-117, see workflow.md §12) · CI with separated credentials and no Google credentials (D-150, workflow.md §16) · external media URLs checked as the contract requires (D-152) · the local part of the M1 verification list passes ([../tech/evaluation.md](../tech/evaluation.md) §14; the Vercel part moves to M5, D-154) · the contract defined · the pipeline goes from check to build to verify · guardrails run · the unstyled site skeleton builds and passes locally from synthetic sample fixtures under a SAMPLE DATA banner (D-151); staging waits for M5 (D-154) · baseline merged to `main` |
| **M2** | Design system and frame | PCR | **Done** 2026-12-20 (baseline `ce06c00`). Tokens, the foundation and frame components (D-156), placement, motion, tidy mode · frame, navigation, app state, data access · the five empty sections navigable locally (D-154) · checks pass · baseline merged to `main` |
| **M3** | Sections | **One PCR per section**, in three waves (D-158) | Every section and detail page built against sample fixtures, with the entry components built in the section that first uses them (D-156) · content-only check passes for every type · baseline merged to `main` |
| **M4** | Real content | Direct `feature/` branches (the owner's content) | No temp markers · publishing checks pass · the content-phase switch merged (D-151) · baseline merged to `main` |
| **M5** | v1 launch | `develop` → `main` as the **declared v1 release** | The Vercel setup done and staging verified: the Vercel part of the M1 verification list passes (D-154) · release gate passes · tagged · `main` served publicly for the first time |

- **Owner tasks before or during M1:** the GitHub setup in [setup.md](setup.md). No Google account or
  project is needed (D-152).
- **Owner tasks at M5 (D-154):** the Vercel setup in [setup.md](setup.md), including confirming Vercel Hobby
  eligibility (personal, non-commercial use, D-143) and adding the staging token as a repository secret
  (D-150).
- Each milestone from M1 to M4 ends with a `develop` → `main` **baseline merge**, approved by the owner.
  `main` isn't served publicly until M5 (D-104).
- **Each milestone ends with a short roadmap review**: what changed, what's next, whether the order still
  holds.

## 2. Section build order in M3 (D-158, refining D-111)
Risk first, as D-111 set out: the hard parts surface early, and Home is put together from finished pieces.
D-158 runs the section PCRs in **three waves**. The two PCRs of a wave run side by side; a wave starts only once
both PCRs of the previous wave are merged into `develop`.

| Wave | PCRs | Why here |
|---|---|---|
| 1 | **Workbench and project pages** · **Beyond Work and trip pages** | Workbench exercises the presenters, the first detail page, the build log and entry expansion. Beyond Work is the first user of the receipt (ledger, score sheet), and adds trip cards and pages and the torn map |
| 2 | **Timeline** · **What's Next** | Timeline has mixed entry types, the registry and in-place case studies: the hardest navigation behaviour. It extends the receipt (toolbox). What's Next (tickets and closure) shares no files with it |
| 3 | **Home** | Depends on the others for exhibits, the teaser and the hero sub-line; adds the receipt's Now variant |

Shared components and files have one owning PCR at a time, recorded in the M3 ownership ledger (D-162).

## 3. Where content lands (D-113)
- Real content is an owner task that **runs in parallel** from M1 on. It gates **only M4 and M5**.
- Sections are built in M3 against **sample fixtures**, which are test data and never content.
- **Launch needs real content in every section** (NFR-CONT-01, FR-GLB-01). Nothing temp ships.
- The owner's checklist is in [../STATUS.md](../STATUS.md) under "Waiting on the owner".

## 4. Later releases (D-112)
Ordered by value, complexity and dependencies (D-014). This is reviewed after launch.

| Order | Group (D-032) | Why here |
|---|---|---|
| 1 | **Polish & media** | Best value for effort: night mode is cheap on the existing tokens. Films wait on the video hosting choice. |
| 2 | **Interactive** (dashboard and sign-in, live Guestbook and moderation) | Heavy. Content changes monthly or less, so it comes once the site has settled. |
| 3 | **Cinematic timeline** | Needs enough history to fill it |
| 4 | **Later** | Small extras |

**Also reviewed after launch:** analytics (D-039, deferred by D-147). It must meet NFR-PRIV-01 as written. The
post-launch review picks its group.

Each later release is **declared** by the owner and passes the release gate for its scope (D-109).
