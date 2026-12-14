# mySpace: Paras Rawat's personal portfolio website

A personal digital scrapbook for **Paras Rawat**, Software Developer at ION, Noida. It shows both the
engineer (career, projects) and the person (travel, video editing, badminton, food). Professional work is
the backbone, and personality sets the identity.

## Where we are
**Planning is complete** (Steps 0–10, milestone M0). Implementation (M1) starts **only on the owner's explicit
go-ahead** (D-011).
The current step, open questions and next actions are on the status board, which loads below.

@docs/STATUS.md

## Ground rules
- **No code, database, auth or API design until the owner explicitly says so** (D-011). The technology was
  chosen in Step 10 ([docs/tech/evaluation.md](docs/tech/evaluation.md)); choosing it doesn't authorise code.
- **Work one planning step at a time** (D-015). Explain the objective and trade-offs, give a recommendation,
  let the owner challenge it, then wait for **explicit approval** before finalising or moving on.
  After a step is approved, show the next step and briefly preview what it will cover before starting it
  (D-034).
- **Docs follow decisions.** Fill in a doc only after its step is approved. Never write assumptions into
  a doc as if they were decided.
- Label every item **Confirmed**, **Proposed**, **Open** or **Deferred**. Only the owner confirms.
- When suggesting visuals, show a rendered preview rather than only describing it.
- **Never publish the phone number** from the résumé. Keep personal data out of external requests (D-010).
- **Every change goes through a branch and an owner-approved merge.** Never merge, push, delete a branch
  or rewrite history without explicit approval. See [docs/process/workflow.md](docs/process/workflow.md)
  (D-103, D-107).
- **Temp content never ships.** Anything marked (temp), fictional, or a placeholder photo or video must
  be replaced or removed before release ([content/inventory.md](docs/content/inventory.md)).
- Explain decisions in plain language, but keep the engineering depth.

## Doc map: read before you…
| Before you… | Read |
|---|---|
| do anything | [docs/STATUS.md](docs/STATUS.md) (loaded above) |
| rely on or question a past decision | [docs/decisions.md](docs/decisions.md) |
| discuss sections, features, content types or voice | [docs/product/product-structure.md](docs/product/product-structure.md) |
| discuss scope or releases | [docs/product/scope-and-releases.md](docs/product/scope-and-releases.md) |
| write or check requirements | [docs/product/requirements.md](docs/product/requirements.md) |
| discuss content, authoring or the editor dashboard | [docs/product/content-model.md](docs/product/content-model.md) + [docs/content/inventory.md](docs/content/inventory.md) |
| do any visual or UI work | [docs/design/visual-identity.md](docs/design/visual-identity.md) + [docs/design/design-system.md](docs/design/design-system.md) + the [prototype](docs/design/reference/prototype-v1.html) |
| discuss architecture or module structure | [docs/architecture/overview.md](docs/architecture/overview.md) + [docs/architecture/modules.md](docs/architecture/modules.md) |
| plan work, use Git, or define "done" | [docs/process/workflow.md](docs/process/workflow.md) + [docs/process/roadmap.md](docs/process/roadmap.md) |
| start or hand off a conversation | [docs/process/collaboration.md](docs/process/collaboration.md) |
| discuss technology | [docs/tech/evaluation.md](docs/tech/evaluation.md) |

A doc whose header says **Status: Not started** has no approved content yet. Don't treat it as a source.

## Updating docs (D-017, D-018)
- The **owner manages every doc**. Edit a doc only for the current approved step, or when the owner asks.
- **Only the primary session edits canonical docs** (decisions, requirements, this file, STATUS, process
  docs, specifications, approved design references), and only after the owner approves. Other sessions
  propose edits in their hand-off or PCR record. Content data (entries, photos, copy) goes through the
  normal branch workflow instead. See [docs/process/collaboration.md](docs/process/collaboration.md) (D-132).
- New decisions enter [docs/decisions.md](docs/decisions.md) only once the owner confirms them; until then
  they live in the plan or PCR record with a temporary label. Never edit a Confirmed entry: supersede it
  with a new one.
- Every doc starts with a header: Status · Planning step · Last updated · Change notes. Add a dated
  change note with every edit. Git holds the full history; the notes keep each doc's story readable (D-101).
- The primary session updates [docs/STATUS.md](docs/STATUS.md) at the end of its working sessions: current
  step, gate states, open questions, deferred items, next actions. Operational updates need no separate
  approval; substantive changes do, and STATUS never records an unapproved decision. Other sessions
  propose STATUS updates in their hand-off (D-130).

## When docs disagree (D-019)
Precedence, highest first: Confirmed decisions (newest first) > approved spec docs > the prototype
(visual questions only) > code. If you find a contradiction, **stop, flag it, and ask the owner**. Never
resolve it on your own. In parallel work, all affected work stops, the primary session presents the
alternatives with a recommendation, and the owner decides (D-133).
