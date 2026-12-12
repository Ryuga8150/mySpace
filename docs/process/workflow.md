# Development workflow

> **Status:** Approved · **Planning step:** 8 · **Last updated:** 2026-12-12
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 8 was approved (D-099 to D-121).
> - 2026-12-12: Step 10 updates (D-143 to D-148): originals in private Drive (§1); staging host (§7); worktree tools confirmed (§12); new §16 on CI, deployments and credentials.
> - 2026-12-12: Step 9 updates (D-130 to D-133): sync merges into direct branches (§3.5); canonical documents and STATUS (§8, §10.2); checkouts and review worktrees (§12); orchestrator duties, cross-PCR overlap (§13); PCR record (§14); example (§15).

How work gets done once building starts: the repository, branches, review and approval, checks, the
Definition of Done, the release gate, worktrees for parallel subagents, and the orchestrator's limits.
Tools and hosting were chosen in Step 10 ([../tech/evaluation.md](../tech/evaluation.md)). The order of work is
in [roadmap.md](roadmap.md).

## 1. Repository and visibility (D-099, D-145)
- **One private repository** holds the code, content, original photos and docs. This settled Q-2: drafts,
  temp content, early confidential ION drafts and originals are never exposed.
- A public showcase, if wanted later, is a **fresh, code-only repository**, never this one made public.
- **Originals aren't in the repository.** They stay in a **private Google Drive**, are never publicly
  shared, and are read through the Drive API by a read-only service account (D-145, superseding D-100).
  Entries refer to them by Drive file ID. Originals are therefore outside Git history.

## 2. Version control and doc history (D-101, D-102)
- Version control started when Step 8 was approved.
- **Bootstrap exception:** the first commit went directly on `main`, and `develop` was created from it.
  Every later change follows §3.
- Doc headers keep **short dated change notes**. Git holds the full detail.
- **`_handoff/`** is in the first commit, so it's recoverable forever. It's removed only after the owner's
  OK (Q-1), on a `chore/retire_handoff` branch, using **only** `rm -rf _handoff`. Never use the old cleanup
  command in `_handoff/README.md`: it also deletes `CLAUDE.md`.

## 3. Branching model (D-103)
Every change goes through a branch and review, **including the owner's own content changes**.

### 3.1 Permanent branches
```
main     ── the released application. Receives merges only from develop and hotfix branches.
develop  ── integration line. Builds the non-public staging site (D-105).
```

### 3.2 Workflow B: direct feature or fix (small, self-contained)
```
develop ──●────────────────────●──────▶
           \                  /  (owner-approved merge)
            feature/name ──●──●
```

### 3.3 Workflow A: Product Change Request (multi-task)
```
develop ──●──────────────────────────────────────────●──────▶
           \                                        /  (owner-approved merge, after PCR verification)
            PCR-name_of_change ──●────────●────────●
                       \        /  \      /
     feature/task_one   ●──●──●     \    /
                                     \  /
           fix/task_two  ●──●─────────●        (each task: own branch + own worktree)
```

### 3.4 Promotion and hotfix
```
develop ──●─────────●────────────────────●──────▶
           \         \ (owner-approved)  ↑ (owner-approved: hotfix back into develop)
main ───────●─────────●──────●───────────┼───▶   merge into main = publish (after launch)
                       \    / (owner-approved)
          hotfix/name   ●──●
```

### 3.5 Merge-target rules (D-103)
| Branch | Created from | May merge into | Never merges into |
|---|---|---|---|
| Task branch (`feature/`, `fix/`, …) inside a PCR | Its PCR branch | **Its own PCR branch only** | `develop`, `main`, another PCR |
| `PCR-…` | `develop` | `develop` only | `main`, another PCR |
| Direct `feature/`, `fix/`, `docs/` or `chore/` | `develop` | `develop` only | `main`, any PCR |
| `hotfix/…` | `main` | `main`, then `develop` | Any PCR or task branch |
| `develop` | (permanent) | `main`; may also be merged into an open PCR branch or an open direct branch to bring it up to date (a sync merge, never a rebase; D-132) | A task branch |
| `main` | (permanent) | Nothing. It only receives. | — |

**Every merge needs the owner's explicit approval** (D-107), including sync merges.

## 4. Choosing a workflow (D-114)
Use a **PCR** when a change needs any of:
- **several tasks**
- **parallel development**
- **meaningful task dependencies**
- **its own integration boundary**

Otherwise use a **direct** `feature/` or `fix/` branch from `develop`. The orchestrator proposes which,
and the owner decides.

**PCR workflow:**
1. Branch `PCR-name_of_change` from `develop`, and write its PCR record (§14).
2. Break it into independently implementable tasks.
3. Map dependencies and shared files (§13.2).
4. Create task branches **from the PCR branch**, each in its own worktree (§12).
5. Implement and test each task independently.
6. Review each task, and merge it into the PCR branch after owner approval.
7. The orchestrator verifies the whole PCR against its original requirements and acceptance criteria.
8. Review the PCR, and merge it into `develop` after owner approval.
9. `develop` is later merged into `main` when publishing or releasing (§6).

**Direct workflow:**
1. Branch `feature/name` or `fix/name` from `develop`.
2. Implement and test.
3. Review.
4. Merge into `develop` after owner approval.

## 5. Naming (D-115)
| Branch | Pattern | Use |
|---|---|---|
| PCR | `PCR-name_of_change` | A multi-task change |
| Feature | `feature/name_of_feature` | New functionality (inside a PCR or direct) |
| Fix | `fix/name_of_issue` | Fixing an existing issue (inside a PCR or direct) |
| Hotfix | `hotfix/name_of_issue` | An urgent fix to what's live, branched from `main` |
| Docs | `docs/name` | Documentation-only work, e.g. planning Steps 9 and 10 |
| Chore | `chore/name` | Repository housekeeping, e.g. the ignore file, `_handoff/` retirement, tool configuration |

- Words are lowercase, joined with underscores, and the prefix is exact. New categories need the owner's
  approval.
- **A PCR task branch and a direct branch look alike.** Git can't create `PCR-x/feature/y` while `PCR-x`
  exists, because a branch name can't also be a folder. So each task branch's **parent PCR is recorded in
  the PCR record and in Git's description for that branch**. The merge-target rules (§3.5) are checked
  against that record.

## 6. Publishing and releasing (D-104)
- **Publish:** any approved change going live, by a merge into `main` once the automated checks pass.
- **Release:** a **declared** roadmap milestone going live (v1 or a later group). It must also pass the
  release gate (§11).
- Promoting `develop` to `main` always needs the automated checks and owner approval. The full gate runs
  **only** for a declared release.
- **Before launch, `main` isn't served publicly.** `develop` is merged into `main` at the end of each
  milestone as an approved baseline. The first public publish is the v1 release.

## 7. Staging (D-105)
`develop` builds a **non-public staging site** from published content only (never drafts, D-064). It's not
indexed and not linked from anywhere. It's a protected Vercel preview with `noindex`, at its default Vercel
address (D-143); how it's deployed is in §16.

## 8. Commits, merges and docs (D-106, D-121)
- **Commit messages:** a short imperative summary plus the reason, citing decision or requirement IDs
  where relevant (e.g. "Add trip page metadata (FR-GLB-11)").
- **Merges keep history:** merge commits only. No squashing, and no rebasing of shared branches.
- **Each release is tagged on `main`** (e.g. `v1.0`) as part of the approved release.
- Code-local docs and **content data** change **in the same change** as the work, owned by the task that
  changes them (D-119).
- **Canonical documents** (decisions, requirements, `CLAUDE.md`, STATUS, process docs, specifications and
  approved design references) are edited **only by the primary session, after the owner's approval**
  (D-132). Other sessions propose edits in their hand-off or PCR record. Canonical edits that go with a
  change are put to the owner in the same approval request, and merged straight after it. If the `docs/`
  branch is behind `develop`, it's first brought up to date with an owner-approved sync merge.
  The full rules are in [collaboration.md §7](collaboration.md).
- **STATUS** is edited only by the primary session. Operational updates need no separate approval of
  their content; substantive changes do (D-130).

## 9. Approval boundaries (D-107)
The owner must explicitly approve:
- merging a task branch into its PCR branch
- merging a PCR branch into `develop`
- merging a direct branch into `develop`
- merging `develop` into `main`
- every hotfix merge, both into `main` and back into `develop`
- sync merges (`develop` into an open PCR or direct branch, including the primary session's `docs/` branch)
- publishing and releasing
- deleting any branch, or rewriting history
- removing a worktree that has uncommitted changes
- creating a remote, pushing, or changing repository settings or visibility

The orchestrator may prepare changes, run checks, review diffs and **recommend** merges. It **never
merges without explicit authorisation**.

## 10. Definition of Done (D-108, D-120)
### 10.1 By type of change
| Applies to | Done means |
|---|---|
| **Every change** | Acceptance checks met · automated checks pass (§10.2) · no phone number, temp content or originals in the output · docs and decisions updated (D-106) · owner approved the merge |
| **+ Code and UI** | No new automated accessibility errors · keyboard and screen-reader spot check · tidy mode and reduced motion checked · no layout shift added · weight warning reviewed (D-082) |
| **+ Design** | New colour pairs added to the contrast table · new components shown in the preview sheet |
| **+ Content** | Alt text · confidential framing for ION work (NFR-CONT-02) · facts match the résumé |

### 10.2 By merge level
| Merge | Automated checks (D-120) | Human verification | Done also means |
|---|---|---|---|
| **Task → PCR** | The full automated suite on the task branch | The orchestrator reviews the diff against the task brief | Only the task's declared files changed (or the change is explained) · a hand-off report in the [collaboration.md §5](collaboration.md) format · an independent review for code and UI (D-127) |
| **PCR → `develop`** | The full suite on the integrated PCR branch | The orchestrator's **integration testing**, and verification against the **PCR's original requirements and acceptance criteria**, including the relevant MAN and LAB items | All tasks merged · only mechanical merge conflicts resolved, anything else taken to the owner (D-133) · an independent PCR review (D-127) · proposals for canonical docs passed to the primary session (D-132) · PCR record closed |
| **Direct → `develop`** | The full suite | Review of the diff against the requirement | §10.1 |
| **`develop` → `main`** | The full suite on `develop`, plus a staging check | Owner approval | If it's a declared release: the release gate (§11) and a tag (D-121) |
| **Hotfix → `main`, then → `develop`** | The full suite, both times | Review | The fix exists on both lines |

**The full automated suite:**
- build
- content checks (D-055)
- the dependency check and content-only check (D-094)
- automated accessibility checks
- the phone, temp and originals scans
- the module tests that exist

The site is small, so running everything everywhere is cheap, and a change can't pass at task level and then fail on `develop`.

## 11. Release gate (D-109)
| Release | Must pass |
|---|---|
| **v1** | **Declared by the owner** as the v1 release. <br>**Every v1 functional requirement.** <br>**Non-functional requirements:** NFR-PERF-01 (blocking lab check) · NFR-A11Y-01 to 03 (including a manual audit) · NFR-CONT-01 to 03 · NFR-SEO-01 and 02 · NFR-PRIV-01 to 03 · NFR-SEC-01 · NFR-COMP-01 · NFR-MAINT-01 and 02. <br>**Recorded, not blocking:** NFR-PERF-02 (D-082) and NFR-SEO-03. <br>**The owner signs off** · tagged on `main`. |
| **Later releases** | Declared by the owner · the same gate applied to the release's scope · regression of everything already live · tagged |

## 12. Worktrees and branch retention (D-116, D-117)
**One task, one branch, one worktree, one agent.** No two agents ever share a working directory.
**Removing a worktree never deletes its branch.** One active writer per worktree at any time; a newly
assigned agent takes over a task's worktree only after the previous one has stopped and its work is
committed or reported (D-131).

**Where:** a sibling folder outside the main checkout, e.g. `../mySpace-worktrees/<branch name with "/" replaced by "-">`. Worktrees are kept outside the repository folder so checks and tools never scan one checkout inside another.

**Rules:**
- Git allows a branch to be checked out in **only one worktree at a time**, which enforces "one task, one place".
- **The main checkout belongs to the primary session** (D-131). Each PCR branch is checked out in its own
  **orchestrator worktree**, e.g. `../mySpace-worktrees/PCR-name_of_change`, even when the primary session
  orchestrates that PCR.

| Step | What happens | Command (Git's own; no extra tool assumed) |
|---|---|---|
| **Create** | The orchestrator creates the task branch from the PCR branch and its worktree in one step, after the dependency and shared-file map (§13.2) and the owner's go-ahead for parallel work | `git worktree add ../mySpace-worktrees/feature-task_one -b feature/task_one PCR-name_of_change` |
| **Assign** | One subagent per worktree, given that folder as its only working directory, plus its brief ([collaboration.md §4](collaboration.md)) | — |
| **Monitor** | List active worktrees and their branches | `git worktree list` |
| **Review** | A detached review worktree at the exact handed-off commit, for the read-only QA reviewer. No branch is created. It's removed once clean. | `git worktree add --detach ../mySpace-worktrees/review-feature-task_one <commit>` |
| **Integrate** | After the task's checks and review pass and the owner approves, the orchestrator merges the task branch into the PCR branch, in the PCR's orchestrator worktree | `git merge --no-ff feature/task_one` (on the PCR branch) |
| **Remove the worktree** | Only once the task is integrated **and** the worktree has no uncommitted or untracked changes. Git refuses a dirty worktree, and forcing it needs the owner's approval. | `git worktree remove ../mySpace-worktrees/feature-task_one` |
| **Tidy up records** | Clears Git's records of worktrees whose folders are already gone | `git worktree prune` |
| **The branch stays** | Removing a worktree **doesn't** delete the branch. Branch deletion (`git branch -d`) only happens on the owner's explicit decision. | — |
| **Revisit later** | Check a retained branch out again in a fresh worktree | `git worktree add ../mySpace-worktrees/feature-task_one feature/task_one` |

Automatic worktree features that invent their own branch names, or clean up branches, aren't used unless they meet these rules. Step 10 confirmed this: Claude Code's worktree features are used only where they keep these rules and D-131; otherwise plain `git worktree` (D-148).

**Branch retention (D-117):**
- **No branch is ever deleted automatically**: PCR, task, direct, hotfix or any other.
- Deletion happens only on the owner's explicit decision, one branch at a time.
- Any remote "delete branch after merge" setting stays off (set up in M1).

## 13. The orchestrator (D-118, D-119)
### 13.1 Responsibilities and limits (D-118)
| The orchestrator does | The orchestrator must not |
|---|---|
| Own the PCR branch, its scope and its PCR record | Merge anything without the owner's explicit approval (D-107) |
| Split the PCR into independently implementable tasks with acceptance criteria | Silently change approved architecture, requirements or decisions to ease integration. It stops and asks the owner instead (D-019). |
| Map dependencies and shared files before any parallel work | Run dependent tasks in parallel |
| Create worktrees and branches, and brief subagents with the task, context, dependencies, acceptance criteria and deliverables | Let two agents share a working directory |
| Review each task's diff and checks, then recommend merges | Delete branches, rewrite history, push, or remove a dirty worktree without approval |
| Resolve **only mechanical** merge conflicts, recording them in the PCR record, and run full integration testing | Resolve any other conflict: it stops affected work and reports, and the owner decides (D-133) |
| | Bypass the release gate or the Definition of Done |
| Verify the whole PCR against its original requirements, then propose the PCR merge | |
| Keep its PCR record current, and pass proposals for canonical docs and STATUS to the primary session (D-130, D-132) | Edit canonical documents or STATUS |

### 13.2 Dependencies and shared files (D-119)
Before starting parallel work, the PCR record lists, for each task:
- **Depends on:** tasks that must be merged into the PCR first. A dependent task starts only after them,
  from the updated PCR branch.
- **Owns files:** the files or modules it may change. Two parallel tasks never own the same file.
- **Shared hot spots** (e.g. the contract, the registry, design-system tokens, shared docs):
  - assigned to one task only, or
  - done first as a small task of their own, before the parallel tasks start
- Anything that can't be separated cleanly is **run in sequence**, not in parallel.
- **Across PCRs (D-133):** before a second PCR session starts, the primary session compares that PCR's
  planned files and areas, including content files, with the PCRs already open, and shows any overlap to
  the owner. The owner decides whether they run in parallel.

## 14. PCR record template
One file per PCR, at `process/pcr/PCR-name.md`, on the PCR branch. It belongs to that PCR's orchestrator,
not the primary session (D-132). The owner reviews it before approving the PCR merge. Briefs, hand-offs and
review reports use the formats in [collaboration.md](collaboration.md).

```
# PCR-name_of_change
Status:        open | integrating | verified | merged
Goal:          <one paragraph>
Requirements:  <FR/NFR IDs and decisions it implements>
Acceptance:    <the PCR's own acceptance criteria>

## Tasks
| Branch | Parent | Depends on | Owns files/modules | Acceptance | Status |
|---|---|---|---|---|---|

## Shared hot spots
<file or module → the one task that owns it, or "done first as its own task">

## Briefs
<per task: the brief (collaboration.md §4)>

## Hand-off reports and reviews
<per task: hand-offs and QA review reports (collaboration.md §5), with the exact commits>

## Proposals
<decisions (temporary labels, e.g. PCR-name/P1) · canonical-doc edits · STATUS updates, for the primary session>

## Conflicts
<competing proposals found · tasks stopped · owner's decision and date (D-133)>

## Integration and verification
<integration test results · acceptance criteria verified (with MAN and LAB items) · open issues>
```

## 15. How it works in practice (example: M3's Timeline PCR)
1. **The orchestrator proposes "PCR-timeline_section"** with a PCR record:
   - **goal and acceptance criteria:** FR-TL-01 to 05, FR-GLB-11 for in-place expansion
   - **tasks:**
     1. `feature/timeline_rows`: the role, education, project, trip and moment row variants
     2. `feature/case_study_expansion`: the case-study variants and the open-entry state in Navigation
     3. `feature/toolbox_receipt`: the derived-view presenter
   - **dependency map:** task 2 depends on task 1's role row. The registry rows are one hot spot, owned by task 1.
2. **You approve the plan.** The orchestrator branches `PCR-timeline_section` from `develop`.
3. **Parallel work starts.**
   - Tasks 1 and 3 have no dependencies, so each gets its own worktree, branch and subagent.
   - Task 2 waits.
4. **Each subagent finishes and reports.** It works only in its own worktree, runs the full suite, commits on its own branch, and hands off: what changed, checks run, proposals. A QA reviewer checks each task at its handed-off commit.
5. **The orchestrator reviews and recommends merging tasks 1 and 3 into the PCR.** You approve, and the orchestrator merges.
6. **The worktrees for tasks 1 and 3 are removed, but their branches stay.** Task 2 then starts from the updated PCR branch.
7. **The orchestrator integrates and verifies.** With all tasks merged, it runs integration testing and checks FR-TL-01 to 05 manually where needed. It passes its proposals for canonical docs to the primary session (D-132) and closes the PCR record.
8. **The PCR merges into `develop`.** The orchestrator recommends the merge and you approve. Staging updates.
9. **At the end of M3, `develop` merges into `main` as a baseline**, with your approval. At M5, the same promotion, declared as the v1 release, runs the release gate, gets tagged, and goes live.

## 16. CI, deployments and credentials (D-143, D-144, D-145)
GitHub Actions runs the full suite (D-120) on every branch. **Each credential is given to a job only for its
purpose**, not because the job runs on `develop` or `main`. Vercel's own Git deployments are off; deploys
use prebuilt output (`vercel deploy --prebuilt`).

| Job | Branch | Full suite | Drive federation (`drive-content` environment) | Vercel token | Deploys |
|---|---|---|---|---|---|
| Checks | Task, direct and PCR branches | Yes, with fixtures and sample photos | **No** | **No** | **No** |
| Content build and validation | `develop` | Yes, with real content | **Yes**: only this job, with `id-token: write` | No | — |
| Staging deploy | `develop` | Uses the validated build | No | **Yes**: `staging` environment, deployable only from `develop` | Protected preview (§7) |
| Content build and validation | `main` | Yes, with real content | **Yes**: only this job | No | — |
| Production deploy, **before the v1 release** | `main` | — | No | **No.** The `production` environment holds no token. | **No** (§6) |
| Production deploy, **after the v1 release** | `main` | Uses the validated build | No | **Yes**: `production` environment, deployable only from `main`. Its token is created as part of the owner-approved v1 release. | Production |

- **Drive federation** is OIDC with Google Workload Identity Federation and service-account
  impersonation, restricted to this repository, the content-build workflow, `develop` and `main`, and the
  `drive-content` environment. No long-lived key exists.
- Staging and production use **separate Vercel tokens**.
- Turning on production deployment is a repository-settings change, which needs the owner's approval (§9).
- Every deployment still follows an owner-approved merge (D-107). Nothing here changes §6 or §9.

