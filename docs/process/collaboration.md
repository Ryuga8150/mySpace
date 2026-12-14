# Multi-conversation collaboration

> **Status:** Approved · **Planning step:** 9 · **Last updated:** 2026-12-13
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 9 was approved (D-122 to D-133).
> - 2026-12-12: Intro updated: session messaging settled by D-148 (Step 10).
> - 2026-12-13: M1 (D-152): "originals" removed from the content-data lists; photos are external references (wording only).

How Claude sessions and subagents work together: roles, context, briefs, hand-offs, reviews, who edits
the canonical documents, conflicts, the end of a session and escalation. The Git side (branches,
worktrees, merges, approvals) is in [workflow.md](workflow.md). Sessions start and message each other with
Claude Code's built-in session tools (D-148).

## 1. Terms
- **Primary session:** the main planning session, where the owner and the lead Claude work. It's the only
  editor of canonical documents. That's administration: **it never decides on the owner's behalf.**
- **PCR session:** a separate session acting as one PCR's orchestrator.
- **Orchestrator:** whoever runs a PCR: a PCR session, or the primary session itself
  ([workflow.md §13](workflow.md)).
- **Canonical documents:** the approved specifications and process records (§7).
- **Content data:** the portfolio itself: entries, photo references, films, real copy (§7).
- **Proposal:** a suggested change to a canonical document, written by a session that can't edit it. It
  sits in that session's hand-off or PCR record until the owner decides on it.

## 2. Roles (D-122)
Roles are hats, not standing conversations. Every session or subagent works in **one declared role per
task**, and its brief names it.

| Role | Typical work | Reads first, after the always-loaded files | May change | Never |
|---|---|---|---|---|
| **Product & Planning** | Planning steps, scope, requirements, roadmap reviews | `decisions.md`, `product/` | Canonical docs for the approved step, **in the primary session only** (D-132) | Code |
| **Architecture & Design System** | Contract, module structure, tokens, components | `architecture/`, `design/`, the prototype | Its owned **code** files (contract, tokens, components). Doc changes are proposals. | Canonical docs (D-132) |
| **Development** (code or content) | Building a task, or adding and changing content entries | The module cards for its modules, the brief's requirements, and `content-model.md` for content | **Only the files its brief says it owns**: code, or content data | Canonical docs (D-132), files outside its brief |
| **QA & Review** | Reviewing a task or a PCR | The brief, the hand-off, the PCR record, the requirements, the Definition of Done | **Nothing. It's read-only.** It produces a review report. | Modifying the implementation, even to fix what it finds (D-127) |

## 3. Loading context (D-123)
1. **Always:** `CLAUDE.md`, which loads `STATUS.md`.
2. **Then:** the brief, plus the PCR record if there is one.
3. **Then only:** the docs the brief lists.

Anything else is read only when a question comes up, using the "Read before you…" table in `CLAUDE.md`.
Agents stay focused, and their context isn't filled with documents they don't need.

## 4. Briefs (D-124)
No agent starts without a brief. The brief for each task is stored in its PCR record, or in the
conversation for a direct branch.

```
Task:           <branch name> · Parent: <PCR or develop> · Role: <role>
Goal:           <one or two sentences>
Implements:     <FR/NFR IDs and decision IDs>
Read:           <the docs and module cards it needs, beyond CLAUDE.md and STATUS>
Owns:           <code files, modules or content files it may change>
Depends on:     <tasks merged first, or "none">
Acceptance:     <checkable criteria>
Checks:         <the full suite (D-120), plus any manual checks>
Deliverables:   <commits on its branch, and a hand-off report>
Out of bounds:  <canonical docs (D-132), files it doesn't own, decisions, resolving conflicts (D-133), merging, deleting, pushing>
Working folder: <worktree path>  (subagents only)
```

## 5. Hand-offs and reviews (D-125, D-127)
**Every task ends with a hand-off.**
- Before handing off, the task agent commits its completed or partial work on its own branch, including
  blocked work that's worth keeping.
- If it can't commit safely, it lists the uncommitted changes and **leaves the worktree untouched**.
- A blocked task with no changes returns only its blocker report.
- The orchestrator records each hand-off in its PCR record (D-119).

**Independent review (D-127).** An agent never reviews its own work alone.
- **Code and UI tasks:** a fresh **QA & Review** subagent reviews each task.
- **Every PCR:** the same kind of reviewer checks the PCR before its merge into `develop` is recommended.
- **Docs-only and content changes on a direct branch:** the orchestrator's review plus the owner's is
  enough.

The reviewer receives the **exact commit that was handed off** and the hand-off. It inspects them
**read-only**, in its own detached review worktree (D-131), and returns a review report to the
orchestrator. Any fixes are made by the original development agent, or a newly assigned development task,
on the same task branch, and then the work is reviewed again. **The reviewer never modifies the
implementation.**

```
Task:          <branch> · Status: done | blocked
Commit:        <the last commit handed off, or "none: no changes" or "uncommitted: see below">
Changed:       <files, and a one-line summary of each>
Uncommitted:   <only if it couldn't commit safely: files and why; the worktree has been left untouched>
Checks:        <what ran, with results; failures quoted>
Acceptance:    <each criterion: met or not met, and how it was checked>
Proposals:     <decisions (temporary labels) · canonical-doc edits · STATUS update (D-130, D-132)>
Conflicts:     <competing proposals or contradictions found; affected work stopped (D-133)>
Questions:     <ambiguities (D-019)>
Limits:        <known gaps and follow-ups>
```
**The QA review report** uses the same header, naming the exact commit reviewed, plus:
- findings: each tied to the brief or acceptance criterion it concerns, ranked by severity
- a verdict: **recommend merge** or **changes needed**

It never contains edits.

## 6. Subagents, sessions and checkouts (D-126, D-131)
| Situation | Use | Where it works |
|---|---|---|
| Planning, canonical documents, STATUS | **The primary session** | The main checkout, on its single open `docs/` branch |
| Orchestrating a PCR | **A PCR session**, or the primary session itself | The PCR's own orchestrator worktree |
| Tasks inside a PCR (code or content) | **Subagents** | One task worktree each |
| Reviews | **A QA & Review subagent** | A detached review worktree at the handed-off commit |
| A direct branch, or a stretch of content work | **A separate session** | Its own worktree |

No two writers ever share a checkout.

**Worktree rules (D-131, clarifying D-116):**
- **One active writer per worktree at any time.** A newly assigned development agent takes over a task's
  worktree only after the previous agent has stopped and its work is committed or reported.
- **The main checkout belongs to the primary session.** Every PCR branch is checked out in its own
  orchestrator worktree, and task merges into the PCR happen there.
- **The reviewer gets a detached review worktree** at the exact handed-off commit, never the moving branch
  tip and never the author's worktree. Commits made after the hand-off need a new hand-off and a new
  review. The review worktree is removed once it's clean, and no branch is created for it.

## 7. Canonical documents vs content data (D-130, D-132)
The primary session is the **only editor** of canonical documents. That's an administrative duty, not
decision-making authority. Other sessions **propose** changes. Canonical edits are made **only after the
owner approves or confirms them**, with one exception: operational STATUS updates.

| What | Canonical? | Who edits it | How changes arrive |
|---|---|---|---|
| `decisions.md` | Yes | Primary session only | Temporary labels. The D-ID and the log entry come **after the owner confirms**. |
| `requirements.md` | Yes | Primary session only | Proposed. Applied **after the owner approves**. |
| `CLAUDE.md` | Yes | Primary session only | Proposed. Applied **after the owner approves**. |
| `STATUS.md` | Yes | Primary session only | **Operational updates:** no separate approval of their content. **Substantive changes:** approval first (D-130). |
| Process docs (`workflow.md`, `roadmap.md`, `collaboration.md`) | Yes | Primary session only | Proposed. Applied **after the owner approves**. |
| Specifications: `product/`, `architecture/`, `design/`, `tech/`, and content specs and schemas such as `content-model.md` | Yes | Primary session only | Proposed. Applied **after the owner approves**. |
| Approved design references (`prototype-v1.html`, `design-system-preview.html`) | Yes | Primary session only | Proposed. Applied **after the owner approves**. |
| PCR records (`process/pcr/PCR-name.md`) | No: belongs to its PCR | That PCR's orchestrator | On its own PCR branch. One file per PCR. |
| **Content data:** project, trip and other entries, photo references, films, real copy, and the working draft `content/inventory.md` (it's draft copy, not a spec) | **No** | **The task that owns those files** (D-119) | The normal feature, PCR or direct workflow, with review and approved merges. Checked against `content-model.md` by the content checks (D-055). |
| Code, and docs that live with the code | No | The task that owns them (D-119) | Same change, same branch (D-106) |

**How a canonical edit lands:**
1. **Approval.** The owner approves or confirms the proposal. Operational STATUS updates skip this step.
2. **Apply.** The primary session applies it on its **single open `docs/` branch**.
3. **Sync if behind.** If that branch was created before changes that have since merged into `develop` (for example, the PCR it documents), it's **brought up to date first**:
   - an owner-approved **sync merge** of `develop` into the `docs/` branch (D-107), with merge commits only and never a rebase (D-121)
   - then the full suite runs (D-120)
   - a non-mechanical conflict during the sync follows D-133
4. **Merge.** The owner approves merging the `docs/` branch into `develop`, straight after the change it documents.

Steps 3 and 4 may be put to the owner in the same request as the PCR merge, but **each merge is named separately and approved explicitly**:
- PCR → `develop`
- `develop` → `docs/` (sync)
- `docs/` → `develop`

Nothing is ever silently rebased, overwritten or merged.

**STATUS updates (D-130):**
- **Operational updates** need no separate approval of their content: factual progress, completed steps,
  the current milestone, blockers, open questions as reported, next actions. The primary session makes
  them when merges or milestones happen, and at the end of its working sessions.
- **Substantive changes** always need the owner's approval first: anything that changes approved scope,
  requirements, decisions, architecture or project direction.
- **A STATUS update never makes, or implies, a decision that hasn't been approved.** Genuine conflicts
  follow D-133.
- STATUS edits still go through the primary session's `docs/` branch, and merging it still needs approval
  (D-103, D-107).

## 8. Conflicts: the owner decides (D-133)
**What counts as a conflict:** two pieces of work or proposals that can't both stand. For example:
- different decisions or requirement changes
- two behaviours for the same thing
- incompatible wording for the same canonical text
- an architecture disagreement
- work that contradicts an approved requirement, decision or design

**What doesn't:** a purely **mechanical merge conflict**, where the same lines were edited and both changes can be kept without choosing between them.
- The orchestrator may resolve one, records it in the PCR record, and the owner sees it when approving the merge.
- **When in doubt, it's treated as a conflict.**

| Step | Who | What |
|---|---|---|
| 1. Stop | Every agent whose work is affected | Stops. If unsure whether its work is affected, it stops. It commits or reports its work (D-125). |
| 2. Report | The agents, through their orchestrators | Report the competing proposals as they are. They don't choose between them, build a workaround or change scope. |
| 3. Present | Primary session | Presents to the owner: <br>• the conflict <br>• the alternatives <br>• the consequences of each <br>• which tasks are stopped <br>• its recommendation <br>**It doesn't resolve the conflict.** |
| 4. Decide | **The owner** | Chooses how to proceed |
| 5. Record | Primary session | Updates the canonical documents to match the decision (D-132) |
| 6. Resume | The orchestrators | Restart the affected work **only on the owner's direction**, after a sync merge from `develop` if it's needed (D-107) |

**Unaffected tasks keep going** throughout.

**Prevention:** before a second PCR session starts, the primary session compares that PCR's planned files and areas, including content files, with the PCRs already open, and shows any overlap to the owner. The owner decides whether they run in parallel. This extends D-119 from tasks to PCRs.

## 9. End-of-session routine (D-128)
No separate session log. Only the primary session touches canonical documents. Nobody ever discards,
resets or removes a worktree that holds work.

| Session | Before it ends |
|---|---|
| **Task subagent** | Commits its completed or partial work on its own branch, then hands off (D-125). If it can't commit safely, it reports the uncommitted changes and leaves the worktree untouched. |
| **PCR session** | 1. Updates **only its PCR record**: task statuses, blockers, progress, next actions, proposals, conflicts. <br>2. Commits on the PCR branch. <br>3. Runs `git worktree list` and **reports** any worktree with uncommitted changes. It never discards, resets or removes one. <br>4. Hands off to the primary session, with its proposals. <br>It edits **no canonical document**. |
| **Primary session** | 1. Makes **operational** STATUS updates, and only those canonical edits the owner has approved, on its single `docs/` branch (D-130, D-132). <br>2. Commits. <br>3. Tells the owner what's waiting: merges (including any sync merge the `docs/` branch needs), proposals and open conflicts. |

The next session starts with tier 1 of D-123. A PCR session then reads its PCR record.

## 10. Escalation (D-129)
When blocked, an agent **stops and reports**. It first keeps any work worth keeping (§5), and never works
around a blocker or quietly widens its task.

| An agent hits… | It does |
|---|---|
| A conflict with another PCR's work or proposals, or with approved requirements, decisions or architecture | **D-133**: stops, reports, and the owner decides |
| Docs that contradict each other | Stops and reports (D-019, D-133) |
| A need to change a file it doesn't own | Stops and reports. The orchestrator re-plans ownership within the PCR (D-119). If that touches another PCR's files, D-133 applies. |
| A dependency that isn't finished | Stops and reports. It doesn't build a stand-in. The orchestrator may re-order tasks within the approved PCR. |
| Acceptance criteria that can't be met without changing an approved decision | Stops and reports (D-133). Only the owner can change decisions. |
| A failing check it can't fix within its task | Stops and reports the failure, quoted |
| Anything involving the phone number or other personal data | Stops and reports (D-010) |

**Reporting chain:** subagent → orchestrator → primary session → owner. Anything that needs a decision always reaches the owner, with options and a recommendation.

## 11. Worked examples
**One task, from brief to merge:**
1. **The orchestrator briefs a subagent** for `feature/timeline_rows`, in its task worktree.
2. **The agent commits at `a1b2c3` and hands off,** proposing a one-line note for `modules.md`.
3. **A review starts.** A detached review worktree is created at `a1b2c3`, and a QA & Review subagent reviews it. The verdict: changes needed.
4. **The original agent fixes it** and hands off at `d4e5f6`.
5. **The re-review**, at `d4e5f6`, recommends merge.
6. **The orchestrator runs the full suite** and recommends the merge.
7. **On approval, it merges** the task into the PCR branch, in its orchestrator worktree.
8. **The PCR is ready.** The owner approves the `modules.md` proposal, and the primary session applies it on its `docs/` branch.
9. **One request, three named merges.** That `docs/` branch was created before the PCR merged. So the primary session asks, in one request:
   - (a) PCR → `develop`
   - (b) the sync merge `develop` → `docs/`
   - (c) `docs/` → `develop`

   After each is approved explicitly, it runs them in that order, with the full suite after the sync.

**A conflict between parallel PCRs:**
- **The clash:** the Timeline PCR proposes that cancelled roles show on the Timeline. The Home PCR's teaser assumes they don't.
- **Both stop:** each orchestrator stops the affected task and reports. Unaffected tasks continue.
- **The primary session presents it:** the options, the effect of each on FR-TL and FR-HOME, and its recommendation.
- **The owner decides.** The primary session updates `requirements.md`.
- **Work resumes on the owner's direction,** after the approved sync merges.

**Content work:** a separate session on `feature/trip_entries_rishikesh` owns those entry and photo files.
- It edits them directly on its branch. They're content data, not canonical.
- It runs the content checks.
- Its merge into `develop` is approved like any other.
- If it finds that `content-model.md` needs a new field, it **proposes** that, and the change follows D-132.
