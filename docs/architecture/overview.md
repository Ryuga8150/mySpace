# Application architecture

> **Status:** Approved · **Planning step:** 5 · **Last updated:** 2026-12-12
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 5 was approved (D-059 to D-069).
> - 2026-12-12: Step 6: §5.1, §8 and §10 updated for D-082 (1 MB becomes an optimisation target); §7 updated for D-083 (scrap placement inputs).

How mySpace is put together: its parts, what each is responsible for, how content flows from files to the
visitor's screen, and where later features connect. This document doesn't depend on any particular tool.
Tools are chosen in Step 10. Content structure is defined in
[../product/content-model.md](../product/content-model.md); requirements in
[../product/requirements.md](../product/requirements.md).

## 1. Principles
1. **Static core.** The public site is static files on static hosting (D-024). It never depends on a live
   service being up (D-069).
2. **Content work happens once, at publish.** Checking, resolving, deriving and preparing photos happen in
   the publish pipeline, never on a visitor's visit (D-060).
3. **The app displays and adds behaviour.** It receives resolved, published data only. It never assembles
   content from raw files (D-059).
4. **Public and preview never mix.** Public output contains published data only. Preview output is local
   and never deployed (D-064).
5. **Later features are isolated add-ons.** The dashboard, Guestbook and analytics connect at defined
   points, and the core doesn't change for them (D-069).

## 2. Architecture at a glance
```
CONTENT STORE (private)        PUBLISH PIPELINE (on each publish)                 PUBLIC OUTPUT (static hosting)
entries, blocks,        ──▶    1 Check    content checks (D-055)            ──▶   app (single-page app)
original photos                2 Resolve  drop drafts, link entries,              published data files
                                          work out derived content                published photos
                               3 Media    originals → published versions          no-script fallback, sitemap
                               4 Build    the app + published data files                │
                               5 Verify   no drafts or originals in output,             ▼
                                          weight-budget warning                   VISITOR'S BROWSER
LOCAL PREVIEW: same pipeline, drafts and temp shown, "PREVIEW"                    the app displays published data;
banner, never deployed                                                            tidy mode, settling, red circle,
                                                                                  case-study open, clock, analytics
LATER (not built): dashboard ──writes──▶ content store ──▶ same pipeline · guestbook service ◀── app module
```

## 3. Parts and responsibilities (D-059)
| Part | Responsible for | Never does |
|---|---|---|
| **Content store** | Holding the content contract: entries, blocks, original photos | Appear in public output |
| **Publish pipeline** | Checking, resolving, preparing media, building, verifying | Run during a visitor's visit |
| **Public output** | Static files: the app, published data files, published photos, the no-script fallback, the sitemap | Contain drafts, temp values, originals or secrets |
| **Local preview output** | The same resolution logic, including drafts and temp values, for the owner only | Get deployed or mixed into public output |
| **The app: presentation** | Turning resolved data into views with the record and scrap layers | Read raw content files |
| **The app: behaviour** | Tidy mode, settling scraps, the red-pen circle, opening entries, the clock, the console note, analytics | Fetch or assemble unpublished content |

## 4. The publish pipeline
| Stage | What it does | Related |
|---|---|---|
| **1 Check** | Runs every content check across the whole published content. Errors block, warnings report. | D-055, NFR-MAINT-02 |
| **2 Resolve** | Drops drafts, resolves references between entries, works out derived content: Timeline, toolbox, map places, hero line, teaser | D-053, D-054, D-060 |
| **3 Media** | Makes published versions of photos from originals: location and device data removed, sized and optimised | D-056, NFR-PRIV-03 |
| **4 Build** | Produces the app and the **published data files** | D-060 |
| **5 Verify** | Confirms public output has no draft or temp content and no original files. Adds up Home's first-visit weight and **warns** on overrun. | D-064, D-067 |

**Two kinds of output, one resolution logic:**
- **Public output:** only resolved published data. This is the only thing deployed.
- **Local preview output:** includes drafts and temp values, shows a "PREVIEW" banner, is kept separate,
  and is **never deployed** (D-064).

Excluding drafts is the pipeline's job. The app doesn't just hide them, because anything in a data file
can be downloaded.

## 5. The app (D-061)
mySpace is a **pure single-page app**. The owner chose it for smooth tab switching and for keeping state
across tabs.

### 5.1 Documented trade-offs (accepted)
- **Search engines** depend on running the app's JavaScript to discover page-specific titles,
  descriptions and content. Crawlers that don't run scripts see only the app shell.
- **Social link previews** show the site-level title, description and card (D-043).
- **Soft-404 risk:** the 404 view may be served with an "OK" (HTTP 200) status, because hosting sends every
  address to the app. The 404 view is marked not-for-indexing (FR-GLB-09).
- **The no-script fallback** gives basic contact and résumé access only, not the full portfolio (D-063,
  FR-GLB-12).
- **Core Web Vitals targets are unchanged** (NFR-PERF-01), with the risk accepted. The 1 MB budget is an optimisation target (NFR-PERF-02, D-082).
- **Kept:** intended public content stays indexable, and page metadata is checked in a real browser
  (NFR-SEO-01).

### 5.2 Navigation rules (D-062, FR-GLB-11)
Every address opens directly and on refresh, because hosting sends every address to the app.

| Change | What happens |
|---|---|
| **Page navigation** (between sections, or to and from a project or trip page) | Update the page title, description and **canonical address** · move focus to the main heading and announce the new page · add **one history step** · count a page view (D-039) |
| **Anchored-entry state** (opening or closing a case study or build-log entry) | Update only the **fragment** · keep the containing page's title and canonical address · **no** history step, no page view (FR-TL-02) |
| **Direct fragment navigation** (shared link, refresh, in-app link) | Open the containing page, then reveal and expand the entry, scroll to it and move focus to it |
| **Back and forward** | Each history step remembers its full address, including the fragment. Going back or forward restores that page with the same entry open and the same scroll position. |
| **Unknown address** | Show the 404 view, marked not-for-indexing |

### 5.3 No-script fallback (D-063, FR-GLB-12)
Without scripts, visitors see your name, one line, contact links and the résumé link. J3 still works; the
full portfolio needs scripts.

## 6. Addresses (D-065)
| Kind | Format | Canonical page? | In sitemap? |
|---|---|---|---|
| Sections | `/`, `/workbench`, `/timeline`, `/beyond-work`, `/whats-next` | Yes | Yes |
| Project detail | `/projects/<id>` | Yes | Yes |
| Trip detail | `/trips/<id>` | Yes | Yes |
| Anchored entries | `<containing page>#<id>`, e.g. `/timeline#ion-data-heavy-screens`, `/projects/plura#plura-log-2024-04-12`, `/whats-next#ticket-01` | No: the canonical address is the containing page | No |

Addresses are lowercase with hyphens, built from IDs (D-050), and never changed. Fragment addresses are
valid and shareable. This covers every row of the address mapping in content-model.md §4.1.

## 7. Record and scrap layers in practice (D-066)
- **Record layer:** the content, always readable and accessible (D-007).
- **Scrap layer:** decoration. Each scrap's rotation and offset are a **fixed calculation**: the entry's
  ID is the seed, the presentation context (section and component slot) may influence it, and the mess
  level sets count, rotation and overlap (D-083). The same entry in the same context always looks the same.
  Nothing is stored, and it's known before drawing, so there's no layout shift (FR-GLB-08, NFR-PERF-01).
- **Tidy mode:** one app-wide setting that hides the scrap layer and straightens items. It's kept in the
  browser tab's state (D-041, FR-GLB-02).
- Screen readers don't see scraps. Any meaning a material carries is also in the record layer
  (NFR-A11Y-02).

## 8. Performance checks: warning vs release gate (D-067, D-082)
- **Every publish:** an automated, advisory warning if Home's first visit is over 1 MB. It never blocks.
- **Every release (v1 and later):** the LAB check of **NFR-PERF-01** (LCP, CLS, INP) **blocks the release**
  if it fails. **NFR-PERF-02** (≤ 1 MB) is an optimisation target: measured and recorded, never blocking.

## 9. Where later features connect (D-069)
Nothing here is built in v1.

| Feature | How it connects | Boundary |
|---|---|---|
| **Editor dashboard** | Writes the content contract into the content store, then runs the **same pipeline and checks** | Never writes public output directly. Sign-in exists only for the dashboard; the public site has no accounts. |
| **Guestbook** | A separate service used by one isolated app module | Notes are stored apart from authored content (D-058). If it fails, the rest of the site is unaffected. How approved notes appear is decided when that release is planned. |
| **Analytics** | One isolated, removable app module, cookie-free | Counts page views on page navigation only (D-039, D-062) |
| **Films** | The media stage gains video handling | Video hosting is decided in Step 10 |

## 10. Deferred to Step 10
- **Data-loading strategy:** on demand, preloading or all at once (D-068). NFR-PERF-02 is an optimisation target (D-082).
- **Hosting fallback:** how hosting sends every address to the app (D-062).
- **Tools:** for the app, the pipeline, media processing, analytics and hosting.
