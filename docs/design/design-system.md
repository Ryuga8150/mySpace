# Design system

> **Status:** Approved · **Planning step:** 6 · **Last updated:** 2026-12-20
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 6 was approved (D-070 to D-083). One item is Open (§3.3).
> - 2026-12-12: Owner answered the Open item: inactive tabs fade only their background (D-084).
> - 2026-12-12: Intro updated: styling tools chosen in Step 10 (D-138).
> - 2026-12-20: M3 plan (D-161, D-163): the torn map is a record illustration kept in tidy mode (§7.1); entry expansion's no-script behaviour, defaults and motion (§10).

This document turns the locked identity ([visual-identity.md](visual-identity.md), the
[prototype](reference/prototype-v1.html), D-012) into a reusable system. It doesn't depend on any tool;
the tools were chosen in Step 10 (SCSS Modules and CSS custom properties, D-138). The rendered companion is the
[preview sheet](reference/design-system-preview.html) (D-081). Where this document adjusts the prototype,
the decision log records why (D-036).

## 1. Principles
1. **The record carries the meaning; scraps carry the feeling.** Every record component stays
   understandable with all scraps removed (§7.3).
2. **Components use roles, never raw values** (D-070), so a night theme later is a remapping, not a
   redesign (D-028).
3. **Accessible by default:** the contrast, size and focus rules below apply to every component, so no
   page has to re-check them (NFR-A11Y-01 to 03).
4. **Nothing jumps:** scrap placement is calculated, photo slots have fixed shapes, and scraps animate
   only position, rotation and opacity (NFR-PERF-01).

## 2. What the prototype check found (12 Dec 2026)
| Finding | Resolution |
|---|---|
| Status green `#2E7D4F` is 4.4:1 on paper, which fails AA for normal text | Darkened to `#2B7549` (D-071) |
| Secondary labels `#7A756A` (4.3:1) and `#8A8478` (3.2–3.5:1) fail on card, receipt and paper | Use the `ink-muted` role `#6B655A` (D-071) |
| Edge `#D9D0BE` and grid `#E7E0D1` are 1.3:1 and 1.2:1 | Decoration only. New `control-border` role for interactive boundaries (D-071) |
| The postmark blue focus outline is 2.7:1 on film and 1.9:1 on the dark drawer | New `focus-on-dark` role (D-071) |
| Red text on highlighter is 4.4:1 | Highlighted text is always ink (D-071) |
| Labels at 11 px are used heavily | Minimum label size is 12 px (D-072) |
| Fonts load from an external font service, which conflicts with NFR-PRIV-01 | Fonts are hosted with the site (D-072) |
| Inactive tabs at 60% opacity are 2.7–3.2:1 | Fade only the tab background; the label stays full `ink` (D-084) |

## 3. Tokens (D-070)
Two layers: **raw values** (the palette) and **roles** (what a colour is for). Components use roles only.
v1 ships the day theme. The night column in visual-identity.md stays as reference for a later release.

### 3.1 Colour roles (day theme)
| Role | Day value | Use |
|---|---|---|
| `paper` | `#F4EFE4` | Page background |
| `card` | `#FBF8F1` | Cards and panels |
| `receipt` | `#FAF7F0` | Receipt, ticket and boarding-pass surfaces |
| `ink` | `#26241F` | Body text, headings, chip text and borders |
| `ink-muted` | `#6B655A` | Secondary text and labels (replaces `#7A756A` and `#8A8478`) |
| `red-pen` | `#B8362B` | Red-pen asides, emphasis, hover state |
| `postmark` | `#3E5C8A` | Postmarks, links where used |
| `status-shipped` | `#2B7549` | "Final cut", "closed" (adjusted from `#2E7D4F`) |
| `highlighter` | `#F6DF6E` | Highlight behind ink text only |
| `tape` | `rgba(232,196,104,.6)` | Tape scraps |
| `edge` | `#D9D0BE` | Decorative borders only |
| `grid` | `#E7E0D1` | Graph-paper texture only |
| `control-border` | `#8C8371` | **New.** Boundary of every interactive control |
| `focus` | `#3E5C8A` | **New.** Focus outline on light surfaces |
| `focus-on-dark` | `#F4EFE4` | **New.** Focus outline on dark surfaces (film, drawer) |
| `tab-home` … `tab-whats-next` | `#E9C46A` · `#D9A38A` · `#9DBBD0` · `#B5CDA9` · `#CDBFE6` | Index-card tabs, in section order: Home, Workbench, Beyond Work, Timeline, What's Next |
| `surface-film` | `#141312` | Contact sheet and film strip |
| `surface-drawer` | `#3A2E22` | The drawer of unfinished projects |
| `surface-graveyard` | `#D9D2C3` | Graveyard cards |

### 3.2 Colour rules (D-071)
- Text meets **4.5:1** against its surface. Large text (≥ 24 px, or ≥ 19 px bold) may go down to 3:1, but
  the roles above meet 4.5:1 anyway.
- Interactive boundaries and focus outlines meet **3:1** against the surface next to them.
- Focus outlines are **2 px**, offset from the element. Use `focus` on light surfaces and `focus-on-dark`
  on `surface-film` and `surface-drawer`.
- Highlighted text is always `ink`.
- `edge` and `grid` never mark anything interactive.

### 3.3 Contrast table: actual pairs
Computed with the WCAG 2.x formula. Status labels use the text colour for their border too, so their rows
are the matching text rows. Rows marked "not allowed" document combinations the rules forbid.

| Pair | Colours | Ratio | Needs | Result |
|---|---|---|---|---|
| ink text on paper | `#26241F` on `#F4EFE4` | 13.5:1 | 4.5:1 | Pass |
| ink text on card | `#26241F` on `#FBF8F1` | 14.6:1 | 4.5:1 | Pass |
| ink text on receipt | `#26241F` on `#FAF7F0` | 14.5:1 | 4.5:1 | Pass |
| ink-muted text on paper | `#6B655A` on `#F4EFE4` | 5.0:1 | 4.5:1 | Pass |
| ink-muted text on card | `#6B655A` on `#FBF8F1` | 5.4:1 | 4.5:1 | Pass |
| ink-muted text on receipt | `#6B655A` on `#FAF7F0` | 5.4:1 | 4.5:1 | Pass |
| red-pen text on paper | `#B8362B` on `#F4EFE4` | 5.1:1 | 4.5:1 | Pass |
| red-pen text on card | `#B8362B` on `#FBF8F1` | 5.5:1 | 4.5:1 | Pass |
| red-pen text on receipt | `#B8362B` on `#FAF7F0` | 5.5:1 | 4.5:1 | Pass |
| postmark blue text on paper | `#3E5C8A` on `#F4EFE4` | 5.9:1 | 4.5:1 | Pass |
| postmark blue text on card | `#3E5C8A` on `#FBF8F1` | 6.4:1 | 4.5:1 | Pass |
| postmark blue text on receipt | `#3E5C8A` on `#FAF7F0` | 6.3:1 | 4.5:1 | Pass |
| status green (adjusted) text on paper | `#2B7549` on `#F4EFE4` | 4.9:1 | 4.5:1 | Pass |
| status green (adjusted) text on card | `#2B7549` on `#FBF8F1` | 5.3:1 | 4.5:1 | Pass |
| status green (adjusted) text on receipt | `#2B7549` on `#FAF7F0` | 5.2:1 | 4.5:1 | Pass |
| ink on highlighter / yellow sticky | `#26241F` on `#F6DF6E` | 11.6:1 | 4.5:1 | Pass |
| tab label on Home tab (active) | `#26241F` on `#E9C46A` | 9.3:1 | 4.5:1 | Pass |
| tab label on Workbench tab (active) | `#26241F` on `#D9A38A` | 7.1:1 | 4.5:1 | Pass |
| tab label on Beyond Work tab (active) | `#26241F` on `#9DBBD0` | 7.7:1 | 4.5:1 | Pass |
| tab label on Timeline tab (active) | `#26241F` on `#B5CDA9` | 9.1:1 | 4.5:1 | Pass |
| tab label on What's Next tab (active) | `#26241F` on `#CDBFE6` | 9.0:1 | 4.5:1 | Pass |
| tab label on Home tab (inactive, prototype: not allowed, D-084) | `#78756E` on `#EDD59B` | 3.2:1 | 4.5:1 | **Fail** |
| tab label on Workbench tab (inactive, prototype: not allowed, D-084) | `#78756E` on `#E4C1AE` | 2.7:1 | 4.5:1 | **Fail** |
| tab label on Beyond Work tab (inactive, prototype: not allowed, D-084) | `#78756E` on `#C0D0D8` | 2.9:1 | 4.5:1 | **Fail** |
| tab label on Timeline tab (inactive, prototype: not allowed, D-084) | `#78756E` on `#CEDBC1` | 3.2:1 | 4.5:1 | **Fail** |
| tab label on What's Next tab (inactive, prototype: not allowed, D-084) | `#78756E` on `#DDD2E5` | 3.2:1 | 4.5:1 | **Fail** |
| tab label on Home tab (inactive, D-084: only background faded) | `#26241F` on `#EDD59B` | 10.8:1 | 4.5:1 | Pass |
| tab label on Workbench tab (inactive, D-084: only background faded) | `#26241F` on `#E4C1AE` | 9.3:1 | 4.5:1 | Pass |
| tab label on Beyond Work tab (inactive, D-084: only background faded) | `#26241F` on `#C0D0D8` | 9.8:1 | 4.5:1 | Pass |
| tab label on Timeline tab (inactive, D-084: only background faded) | `#26241F` on `#CEDBC1` | 10.7:1 | 4.5:1 | Pass |
| tab label on What's Next tab (inactive, D-084: only background faded) | `#26241F` on `#DDD2E5` | 10.6:1 | 4.5:1 | Pass |
| muted label on film / contact sheet | `#A39C8E` on `#141312` | 6.8:1 | 4.5:1 | Pass |
| light text on film / video overlay | `#EEE7D8` on `#141312` | 15.1:1 | 4.5:1 | Pass |
| label on dark drawer | `#C9B89C` on `#3A2E22` | 6.8:1 | 4.5:1 | Pass |
| text on graveyard card | `#4A453C` on `#D9D2C3` | 6.3:1 | 4.5:1 | Pass |
| epitaph handwriting on graveyard card | `#7A2A20` on `#D9D2C3` | 6.4:1 | 4.5:1 | Pass |
| red-pen aside on paper (≥ 20 px) | `#B8362B` on `#F4EFE4` | 5.1:1 | 4.5:1 | Pass |
| red-pen aside on card (≥ 20 px) | `#B8362B` on `#FBF8F1` | 5.5:1 | 4.5:1 | Pass |
| red text on highlighter (not allowed, D-071) | `#B8362B` on `#F6DF6E` | 4.4:1 | 4.5:1 | **Fail** |
| chip text and border on card | `#26241F` on `#FBF8F1` | 14.6:1 | 4.5:1 | Pass |
| chip hover text and border on card | `#B8362B` on `#FBF8F1` | 5.5:1 | 4.5:1 | Pass |
| control-border vs paper | `#8C8371` on `#F4EFE4` | 3.3:1 | 3:1 | Pass |
| control-border vs card | `#8C8371` on `#FBF8F1` | 3.5:1 | 3:1 | Pass |
| focus (blue) vs paper | `#3E5C8A` on `#F4EFE4` | 5.9:1 | 3:1 | Pass |
| focus (blue) vs card | `#3E5C8A` on `#FBF8F1` | 6.4:1 | 3:1 | Pass |
| focus (blue) vs receipt | `#3E5C8A` on `#FAF7F0` | 6.3:1 | 3:1 | Pass |
| focus (blue) vs highlighter | `#3E5C8A` on `#F6DF6E` | 5.1:1 | 3:1 | Pass |
| focus (blue) vs Home tab | `#3E5C8A` on `#E9C46A` | 4.1:1 | 3:1 | Pass |
| focus (blue) vs Workbench tab | `#3E5C8A` on `#D9A38A` | 3.1:1 | 3:1 | Pass |
| focus (blue) vs Beyond Work tab | `#3E5C8A` on `#9DBBD0` | 3.4:1 | 3:1 | Pass |
| focus (blue) vs Timeline tab | `#3E5C8A` on `#B5CDA9` | 4.0:1 | 3:1 | Pass |
| focus (blue) vs What's Next tab | `#3E5C8A` on `#CDBFE6` | 3.9:1 | 3:1 | Pass |
| focus (blue) vs graveyard card | `#3E5C8A` on `#D9D2C3` | 4.5:1 | 3:1 | Pass |
| focus (blue) vs film (not allowed, D-071) | `#3E5C8A` on `#141312` | 2.7:1 | 3:1 | **Fail** |
| focus-on-dark (paper) vs film | `#F4EFE4` on `#141312` | 16.2:1 | 3:1 | Pass |
| focus (blue) vs drawer (not allowed, D-071) | `#3E5C8A` on `#3A2E22` | 1.9:1 | 3:1 | **Fail** |
| focus-on-dark (paper) vs drawer | `#F4EFE4` on `#3A2E22` | 11.5:1 | 3:1 | Pass |

> **Inactive tabs (D-084):** the prototype faded the whole inactive tab, label included, to 60% opacity
> (2.7–3.2:1, failing AA). Inactive tabs now fade **only their background** (the tab colour at 60% over
> `paper`) and keep the label in full `ink` (9.3–10.8:1). The prototype rows above stay as a record of
> why; that treatment must not ship.

## 4. Type (D-072)
| Role | Font | Used for |
|---|---|---|
| Handwriting | Caveat 400 / 500 | Red-pen asides, captions, polaroid labels |
| Editorial | Instrument Serif 400 | Headlines |
| Body | System sans | Body text |
| Label | System mono | Kickers, labels, timecodes, tabs |

- **Scale (starting point, refined in the preview sheet):** 12 · 14 · 16 · 20 · 24 · 34 · 48 px.
- **Minimums:**
  - body 16 px
  - labels 12 px (raised from the prototype's 11 px)
  - **meaningful handwriting ≥ 20 px**; decorative handwriting may be smaller (NFR-A11Y-03)
- **Font hosting:** fonts are served with the site (no third-party request, NFR-PRIV-01), trimmed to Latin
  characters, and only the weights listed above are loaded.

## 5. Spacing and layout
- **Spacing scale (D-073):** 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 px. Every gap uses a value from it.
- **Two layouts, one breakpoint (D-074):** **768 px of viewport width**, which is not a device
  distinction.
  - **Below 768 px:** the mobile journal, a designed vertical scroll.
  - **From 768 px:** the desktop layout, scaling smoothly to a maximum content width (set in the preview
    sheet).
  - A tablet, a narrow desktop window or a rotated phone gets the layout for its current width.
  - Everything works from 360 px (NFR-COMP-01).
- **Photo slots:** every slot has a fixed shape set by its component, so space is reserved before the
  photo loads (D-080).

## 6. Mess gradient and scrap placement
### 6.1 Mess level (D-075)
The mess level controls **how many scraps** a component gets, **how far** items rotate, and **whether
items may overlap**.

| Section | Desktop | Mobile |
|---|---|---|
| Home (composed) | 1 | 1 |
| Workbench (structured) | 1 | 1 |
| Timeline (cinematic) | 2 | 1 |
| What's Next (unfinished) | 2 | 1 |
| Beyond Work (loose collage) | 3 | 2 |

- Mobile drops one level but **never below 1**, so the scrapbook stays and nothing overlaps on small
  screens.
- **Tidy mode is level 0 everywhere:** no scraps.
- Exact counts and angles per level are set in the preview sheet.

### 6.2 Placement inputs (D-083, refining D-066)
| Input | Role |
|---|---|
| **Entry ID** | The fixed seed |
| **Presentation context**: the section and the component slot | May change placement, so an entry can sit differently on Home than on its project page |
| **Mess level** for that section and layout | Sets scrap count, rotation range and overlap |

**Rule:** the same entry in the same context at the same mess level always produces the same placement.
Nothing is stored, and nothing is random.

## 7. Building blocks (D-076)
### 7.1 Record components
These carry content. They're always accessible and kept in tidy mode.

| Group | Components |
|---|---|
| Frame | Index-card tabs · tidy toggle · résumé link · section header · footer (clock, postmark, contact tags) · 404 view · no-script fallback |
| Entries | Exhibit card · project card · trip card · Timeline row (full and compact) · case-study panel · build-log entry · ticket |
| Receipts | One receipt component with variants: Now, toolbox, ledger, score sheet |
| Small parts | Status label · chip · photo with caption · place list · **red-pen aside** |
| Illustrations | **Torn map** (Beyond Work, FR-BW-03): a record illustration, not a scrap. Kept in tidy mode, straightened; hidden from screen readers, because its places list, shown as text, carries the meaning (D-163) |

### 7.2 Scrap pieces
These are decoration. They're hidden from screen readers and removed in tidy mode.

Tape · staple · postmark stamp · sticky-note backing · **red-pen marks** (circle, underline, arrow,
strike) · highlighter · circled frame · paper and grid texture · film-strip edge · doodles.

Every scrap is **attached to one record component** and positioned relative to it (§6.2).

### 7.3 Rules for every component
- **Record independence:** every record component remains understandable and communicates its essential
  information when **all scraps are removed**. Tidy mode is the test.
- **No scrap holds the only copy of any meaning** (§8).
- **Red pen comes in two kinds:**

| | Red-pen **marks** | Red-pen **asides** |
|---|---|---|
| What | Circles, underlines, arrows, strikes | The owner's written comments |
| Layer | Scrap (decoration) | Record (content) |
| Screen readers | Hidden | Read |
| Tidy mode | Removed | Kept, in the body font |
| Rules | — | AA contrast, ≥ 20 px |

## 8. Materials and their text equivalents (D-077, NFR-A11Y-02)
| Material | Means | Text in the record layer |
|---|---|---|
| Tape | In progress / rough cut | Status label "Rough cut" |
| Staple | Shipped / final cut | Status label "Final cut" |
| Postmark | Place and date | Place and date as text |
| Highlighter | Key result | The result is also emphasised in the text |
| Sticky note | Goal | The ticket's own text |
| Circled frame | Favourite | A "Favourite" label |
| Red-pen marks | Emphasis | Decoration only |

## 9. Tidy mode across the system (D-078)
| Aspect | Tidy mode on |
|---|---|
| Mess level | 0 in every section |
| Scraps | All hidden, including textures (plain `paper` colour) |
| Rotation and overlap | None |
| Handwriting | Switches to the body font, with every word kept |
| Record content and controls | Unchanged |

Tidy mode is one app-wide setting kept for the browser tab (D-041, D-066).

## 10. Motion (D-079)
| Token | Value | Used for |
|---|---|---|
| `fast` | 150 ms | Control feedback, the page-navigation fade |
| `base` | 250 ms | Expanding a case study or build-log entry |
| `slow` | 700 ms | Scraps settling |
| `draw` | 900 ms | The red-pen circle |
| Easing | One soft ease-out, no bounce | Everything |
| Stagger | A small delay between scraps | Settling |

**Rules:**
- **Decoration animates.** Record content is never hidden or delayed by an animation.
- Scraps animate only position, rotation and opacity, so there's no layout shift.
- **Navigation-transition exception:** on page navigation, page content fades in over 150 ms. This is the
  only decorative motion applied to record content. It's off under reduced motion.
- **Entry expansion (D-161):** without scripts, every build-log entry and case study is fully visible.
  Collapsing exists only with scripts, decided before first paint, with no flash or layout shift. Defaults: on
  the project page the newest build-log entry is expanded and the rest collapsed; on the Workbench featured
  excerpt the newest three are collapsed; Timeline case studies are all collapsed. The motion below plays only
  when the visitor toggles; the first state and a state restored by Back or Forward appear instantly.
- **Entry expansion motion:** an entry expands over 250 ms when the visitor opens it. It's visitor-initiated,
  so it isn't counted as layout shift. It's instant under reduced motion.
- **Replay:** settling and the circle play **once per section per browser tab**. That's remembered for the
  tab, so refreshing or revisiting a section in the same tab shows the final state. A new tab starts
  fresh.
- **Reduced motion:** nothing animates. Everything appears in its final state, and the circle is already
  drawn.

## 11. Textures and imagery (D-080)
- **Grid and base paper** are drawn in code. **Scrap pieces** are small vector graphics. There's **one**
  small repeating paper-grain image.
- **Weight:** no separate ceiling for decorative assets. They're optimised during implementation against
  the overall optimisation target (NFR-PERF-02, D-082). The Core Web Vitals gate (NFR-PERF-01) still
  applies.
- **Later:** real materials (scans of tickets, the owner's handwriting) may replace stock pieces.

## 12. Verification
- The contrast table (§3.3) covers every foreground and background pair actually used. New pairs are added
  before they're used.
- Every record component is reviewed with all scraps removed.
- Every material has a text equivalent, and every red-pen use is classed as a mark or an aside.
- The preview sheet shows tidy mode, reduced motion, replay-once, and the layouts at 360, 430, 767, 768,
  1024 and 1366 px.
