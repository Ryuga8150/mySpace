# _handoff: project context so far (TEMPORARY)

> This folder is a stop-gap. It holds every decision made in the first design chat so new chats in
> `mySpace` start with the same context. Delete `_handoff/` and the root `CLAUDE.md` once real docs
> exist (or move the parts you want into `docs/`).

## The project
A personal portfolio website for **Paras Rawat**, Software Developer at ION, Noida.
It's a personal digital scrapbook that shows both the engineer (career, projects) and the person
(travel, video editing, badminton, food). Professional work is the backbone, and personality sets
the identity.

## Where we are (as of 10 Dec 2026)
| Stage | Status |
|---|---|
| 1. Product structure (sections, content types) | Agreed |
| 2. Visual identity ("Field Notes & Footage") | Approved by owner ("I like the look") |
| 3. Content draft v1 (résumé + chat facts, stand-ins for gaps) | Rendered as prototype v1. Awaiting corrections or "lock" |
| 4. Editor dashboard (guest vs editor profiles) | **Next discussion** |
| 5. Real copy | Later. Owner supplies accurate data during development |
| 6. Tech stack | Later. Chosen to fit the product |
| 7. Implementation | Not started |

## Ground rules for any chat working here
- **No code, tech stack, database, auth or API design until the owner explicitly says so.** The process
  is iterative brainstorming. Propose, show previews, then refine.
- When suggesting visuals, the owner prefers to **see** a preview (rendered mock-up) over reading a
  description.
- **Never publish the phone number** from the résumé. Keep personal data out of external requests.
- Photos and videos are placeholders until the owner provides real ones.

## Reading order
1. [01-product-structure.md](01-product-structure.md): sections, what each holds, content types, voice
2. [02-visual-identity.md](02-visual-identity.md): the "Field Notes & Footage" design language
3. [03-content-v1.md](03-content-v1.md): real facts vs stand-ins, contact links
4. [04-open-items-and-next.md](04-open-items-and-next.md): what still needs verifying, what comes next
5. [prototype/v1.html](prototype/v1.html): open in a browser. The clickable visual reference for all of the above

## Cleanup
```bash
rm -rf _handoff CLAUDE.md
```
