# 02 · Visual identity: "Field Notes & Footage" (approved)

Reference render: [prototype/v1.html](prototype/v1.html)

## Concept
A personal digital scrapbook built from three settings:
- **Field journal** is the base: paper, graph grid, handwriting, postmarks, tickets, receipts.
- **Cutting room** for motion, the Timeline and photo language: film strips, contact sheets, timecodes,
  edit-style cuts. It nods to the owner's video editing.
- **Desk** for the Guestbook.

**Light mode = day journal. Dark mode = "night edit" cutting room.**

Long term it should be built from the owner's *real* material (handwriting, scanned tickets and
receipts, footage frames, palette sampled from trips), not stock textures.

## Two layers
- **Record layer:** the professional content. Always readable, semantic and accessible.
- **Scrap layer:** decorative tape, stamps, doodles, rotations. Hidden from screen readers
  (`aria-hidden`), and removed by **Tidy up**.

## Material semantics (decoration carries meaning)
| Material | Means |
|---|---|
| Tape | in progress / rough cut |
| Staple | shipped / final cut |
| Postmark | place + date |
| Red pen | commentary, the owner's aside |
| Highlighter | key result |
| Sticky note | goal |
| Circled frame | favourite |

## Mess gradient by section
Home **composed** · Workbench **structured** · Beyond Work **loose collage** · Timeline **cinematic** ·
What's Next **unfinished** · Guestbook **communal**

## Type
- **Caveat** (handwriting): captions, red-pen notes, polaroid labels
- **Instrument Serif** (editorial): headlines
- System **sans** for body text, system **mono** for kickers, labels, timecodes and tabs

## Colour (from the prototype)
| Token | Day | Night |
|---|---|---|
| paper | `#F4EFE4` | `#1C1B19` |
| card | `#FBF8F1` | `#262421` |
| ink | `#26241F` | `#EEE7D8` |
| ink2 (muted) | `#6B655A` | `#A39C8E` |
| grid | `#E7E0D1` | `#262420` |
| red pen | `#B8362B` | `#E8806E` |
| blue (postmark) | `#3E5C8A` | `#93B4E2` |
| green (closed/shipped) | `#2E7D4F` | `#7CC79A` |
| highlighter | `#F6DF6E` | `#6B5A14` |
| tape | `rgba(232,196,104,.6)` | `rgba(242,201,76,.32)` |
| edge | `#D9D0BE` | `#3A3733` |

Section tab colours (index-card tabs): Home `#E9C46A` · Workbench `#D9A38A` · Beyond Work `#9DBBD0` ·
Timeline `#B5CDA9` · What's Next `#CDBFE6` · Guestbook `#E8DCC4`

## Interactions
- **Tidy up / Résumé view** toggle: hides scraps, un-rotates items, gives a clean layout
- **Visitor passport:** stamps per section visited; all 6 unlock outtakes
- **Edit-style cut** transitions between sections
- Scraps **settle** into place on scroll. Shuttlecock-arc entrances
- **Self-drawing red-pen circle** on Exhibit A (annotations that draw themselves are used on proof only)
- Scrubbable timeline (year slider)
- Draggable guestbook notes on a desk
- Hidden details: a console note, a 404 page, a local-time timecode clock in the footer, maybe a tiny
  badminton rally game

## Rules
- **Scrap placement is generated from each entry's ID** (seeded rotation and offset), so new entries
  need no manual layout.
- Respect **prefers-reduced-motion** (no cuts, settles or self-drawing).
- **Mobile** is a designed vertical journal scroll, not a squeezed desktop.
- Decoration never blocks reading. Contrast holds in both modes.
