# 01 · Product structure (agreed)

> **Status:** Approved (carried over from the design chat) · **Planning step:** pre-planning · **Last updated:** 2026-12-11
>
> **Change notes**
> - 2026-12-11: Moved word for word from `_handoff/01-product-structure.md` (Step 0, D-020). Only link paths changed.
> - 2026-12-12: Added a note under "Content types": [content-model.md](content-model.md) is now the source of truth, with the Moment type added (Step 4, D-048, D-052).

## Core idea
- **Logbook structure:** almost everything is a dated *entry*, shown in many views (Home, Timeline,
  map, section pages).
- **Two-speed principle:** Home answers the 30-second visitor (a recruiter). Every click deeper rewards
  the curious.
- **Owner profile that shapes emphasis:** early career (0–2 years), so projects, learning speed and
  education carry weight. Fewer but deeper case studies. Work is **mostly confidential**, so impact is
  framed without exact numbers or names.

## Sections (current names)
Main nav: **Home · Workbench · Beyond Work · Timeline · What's Next · Guestbook**

> History: an earlier draft used Home · Workshop · Work · Life · Next · Log. The mapping is Workshop →
> Workbench, Work + Log → Timeline (career, education and the chronological archive), Life → Beyond
> Work, Next → What's Next. Guestbook is new. About was folded into Home and Timeline.

### Home (composed, the 30-second answer)
1. **Hero:** storyteller identity line + sub-line (name · role · company · city) + a candid **photo of the
   owner**. Actions: see my work · Résumé view (tidy mode) · say hi. No "open to work" status chip.
2. **Proof strip, "Exhibits A–C":** 3 result-first cards (1 work outcome, 1 project, 1 academic
   highlight), each linking deeper.
3. Compact timeline teaser.
4. **"Now" receipt:** building / learning / next trip / currently playing or eating.
5. Contact links (luggage tags) + postmark.

### Workbench (structured, projects)
- Shelves by status: **final cut** (shipped), **rough cut** (in progress), **test footage**
  (experiments/ideas), **the drawer** (graveyard, with "cause of death").
- One featured project with a lab-notebook build log.
- The portfolio itself is a rough-cut project here.
- Course/tutorial builds are labelled **"built while learning"** with a "+ added" line saying what was
  built beyond the original.

### Beyond Work (loose collage, personal life)
- Trips are **video first** (hero film), each opening a trip page: places, dates, short story,
  field-note one-liners, photos, "how I cut it". Photo cover when there's no film.
- Showreel is travel only.
- Light presence of food (pad thai ledger), badminton (score sheet), a torn map of places visited.

### Timeline (cinematic, career + education + archive)
- A scrubbable **video-editor-style timeline** with parallel tracks: builds · work · school · travel ·
  life. Zoomable or scrubbable by year.
- Roles open into 2–4 **case studies** (one screen, expandable deep dive).
- Education is a chapter on this timeline.
- Skills appear in context (a "toolbox" receipt), never as a grid or progress bars.

### What's Next (unfinished, goals as an issue tracker)
- **Main quests** (career) and **side quests** (life). Each has a status, a priority, a wry one-liner and a
  "closed by" link to the entry that completed it.
- Some tickets deliberately never close ("be better than yesterday").
- A map of future routes.

### Guestbook (communal, visitors' desk)
- Visitors leave short notes that land on a desk (draggable), with a stamp.
- Needs **moderation** (editor approves) and form validation.
- Prompt: "leave a note / send me a travel or food recommendation".

## Global features
- **Tidy up / Résumé view:** one toggle hides decorative scraps and straightens everything into a clean,
  recruiter-friendly layout. Always one click away.
- **Visitor passport:** a stamp for each section visited. All 6 unlock "outtakes".
- Contact always reachable (Home, Guestbook, footer).
- Footer: local-time timecode clock (Asia/Kolkata).

## Content types (what a visitor sees)

> **Note (Step 4):** [content-model.md](content-model.md) is now the source of truth for content types
> and fields. It adds the **Moment** type (D-048) and refines the fields below (D-052). The table below is
> kept as the original design-chat record.

Every entry shares: title, date or range, one-line summary, cover, optional place, skills/tags, links,
related entries.

| Type | Kind | Fields |
|---|---|---|
| **Role** | container | company, title, dates, location, one-line context, case studies |
| **Education** | container | institution, degree, dates, highlights (projects, competitions, awards) |
| **Project** | container | status, pitch, why I built it, stack, demo/repo, progress %, media, lessons; graveyard → cause of death; "built while learning" flag + "added" note |
| **Case study** | entry | TL;DR + outcome, problem, my part, constraints/trade-offs, outcome, skills, optional redrawn diagram, "what I'd do differently" |
| **Build log** | entry | date, what changed, what's next, optional media; can move project progress |
| **Trip** | entry | hero film, places (map pins), dates, story, field notes, photos, "how I cut it" |
| **Next ticket** | entry | title, quest type (main/side), status, priority, one-liner, closed-by link |
| **Guestbook note** | visitor | name, note, optional link; moderated |

Deferred types (added later without restructuring): Food, Badminton, Notes/TILs, optional "Lab rebuild"
(a public simplified rebuild of a confidential work problem).

**Confidentiality patterns for case studies:** relative change ("~2× faster"), scale bands, generic
product description ("a financial-markets product"), redrawn architecture, focus on reasoning.

## Voice: Storyteller
Reflective and personal in headlines and intros. Precise and result-first in proof cards and case
studies. Wry in the margins (tickets, field notes, the drawer).

## Constraints carried forward
- Adding an entry should take about **2 minutes** (one photo + two lines). This drives the editor design.
- The storyteller hero must never delay proof. The exhibits sit directly below it.
- **Future requirement:** two profiles. **Guest** (public viewing) and **Editor** (owner manages all content
  from a dashboard without editing code). Not designed yet. It's the next discussion.
