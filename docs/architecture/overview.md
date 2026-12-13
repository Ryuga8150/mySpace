# Application architecture

> **Status:** Approved · **Planning step:** 5 · **Last updated:** 2026-12-13
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 5 was approved (D-059 to D-069).
> - 2026-12-12: Step 6: §5.1, §8 and §10 updated for D-082 (1 MB becomes an optimisation target); §7 updated for D-083 (scrap placement inputs).
> - 2026-12-12: Step 10 (D-135 to D-147): §5 rewritten for pre-rendered static pages (D-136 supersedes D-061), with a real 404; data travels inside page files with a deliberate prefetch (D-142); originals in private Drive (D-145); analytics deferred (D-147); §8 performance wording aligned with NFR-PERF-01; §10 now records what Step 10 settled.
> - 2026-12-13: M1 (D-152): photos are external URLs, so the pipeline has no media stage (§1–§4); third-party image requests noted (§4); Films row and §10 updated (Q-4 narrowed to the provider).

How mySpace is put together: its parts, what each is responsible for, how content flows from files to the
visitor's screen, and where later features connect. The tools were chosen in Step 10 and are in
[../tech/evaluation.md](../tech/evaluation.md). Content structure is defined in
[../product/content-model.md](../product/content-model.md); requirements in
[../product/requirements.md](../product/requirements.md).

## 1. Principles
1. **Static core.** The public site is static files on static hosting (D-024). It never depends on a live
   service being up (D-069).
2. **Content work happens once, at publish.** Checking (including photo references), resolving and deriving
   happen in the publish pipeline, never on a visitor's visit (D-060).
3. **The app displays and adds behaviour.** It receives resolved, published data only. It never assembles
   content from raw files (D-059).
4. **Public and preview never mix.** Public output contains published data only. Preview output is local
   and never deployed (D-064).
5. **Later features are isolated add-ons.** The dashboard, Guestbook and analytics connect at defined
   points, and the core doesn't change for them (D-069). Analytics isn't in v1 (D-147).

## 2. Architecture at a glance
```
CONTENT STORE (private)        PUBLISH PIPELINE (on each publish)                 PUBLIC OUTPUT (static hosting)
entries, blocks,        ──▶    1 Check    content checks (D-055),           ──▶   pre-rendered pages + app,
photo URLs (external                      photo references (D-152)                each page carrying its data
hosts, D-152)                  2 Resolve  drop drafts, link entries,              (photo URLs, no photo files)
                                          work out derived content                404.html, sitemap
                               3 Build    pages, the app and their data                 │
                               4 Verify   no drafts, temp or media files                ▼
                                          in output, weight-budget warning        VISITOR'S BROWSER
LOCAL PREVIEW: same pipeline, drafts and temp shown, "PREVIEW"                    the app displays published data
banner, never deployed                                                            and loads photos from their hosts;
                                                                                  tidy mode, settling, red circle,
                                                                                  case-study open, clock, prefetch
LATER (not built): dashboard ──writes──▶ content store ──▶ same pipeline · guestbook service ◀── app module
```

## 3. Parts and responsibilities (D-059)
| Part | Responsible for | Never does |
|---|---|---|
| **Content store** | Holding the content contract: entries and blocks, with photos referenced by public HTTPS URL at their external hosts (D-152) | Appear in public output |
| **Publish pipeline** | Checking (including photo references), resolving, building, verifying | Run during a visitor's visit |
| **Public output** | Static files: the pre-rendered pages and the app, each page's published data (with photo URLs), `404.html`, the sitemap | Contain drafts, temp values, copies of content media, or secrets |
| **Local preview output** | The same resolution logic, including drafts and temp values, for the owner only | Get deployed or mixed into public output |
| **The app: presentation** | Turning resolved data into views with the record and scrap layers | Read raw content files |
| **The app: behaviour** | Tidy mode, settling scraps, the red-pen circle, opening entries, the clock, the console note, the section prefetch (D-142) | Fetch or assemble unpublished content |

## 4. The publish pipeline
| Stage | What it does | Related |
|---|---|---|
| **1 Check** | Runs every content check across the whole published content, including photo references (HTTPS URL, not a sharing page, alt text). Errors block, warnings report. Hosts aren't contacted. | D-055, D-152, NFR-MAINT-02 |
| **2 Resolve** | Drops drafts, resolves references between entries, works out derived content: Timeline, toolbox, map places, hero line, teaser | D-053, D-054, D-060 |
| **3 Build** | Produces the pre-rendered pages and the app, with each page's **published data** inside its own files | D-060, D-136, D-142 |
| **4 Verify** | Confirms public output has no draft or temp content and no copies of content media files. Adds up Home's first-visit weight and **warns** on overrun. | D-064, D-067 |

**Two kinds of output, one resolution logic:**
- **Public output:** only resolved published data. This is the only thing deployed.
- **Local preview output:** includes drafts and temp values, shows a "PREVIEW" banner, is kept separate,
  and is **never deployed** (D-064).

Excluding drafts is the pipeline's job. The app doesn't just hide them, because anything in the output
can be downloaded.

**External media (D-152):** the pipeline never downloads or processes photos. The visitor's browser loads
each photo from its external host, so that host sees the visitor's request, and the host's availability
and the photo's size affect the page. The owner prepares photos before publishing them, including removing
location and device data (NFR-PRIV-03).

## 5. The app (D-136)
mySpace is built as **pre-rendered static pages with navigation in the browser** (D-136, which supersedes
D-061's pure single-page app). D-061's goals stay: smooth tab switching, and state kept across tabs by a
root layout that never reloads.

### 5.1 What this gives and keeps
- **Search engines** get each page's own HTML, with its title, description and content.
- **Social link previews** still show the site-level title, description and card (D-043).
- **Unknown addresses** get the 404 view with a **real HTTP 404 status**. There's no catch-all rewrite to
  the app (FR-GLB-09).
- **Without scripts**, visitors see the pre-rendered pages, which meets and exceeds D-063's minimum
  (FR-GLB-12).
- **Core Web Vitals targets are unchanged** (NFR-PERF-01). The 1 MB budget is an optimisation target
  (NFR-PERF-02, D-082).
- **Kept:** intended public content stays indexable, and page metadata is checked in a real browser
  (NFR-SEO-01).

### 5.2 Data loading (D-142)
- Each page carries only its own data. Home loads only its own at first.
- The navigation tabs don't prefetch on view. After Home's `load` event, a deterministic trigger
  prefetches the four other sections' data (details in [../tech/evaluation.md](../tech/evaluation.md) §5).
- Project and trip pages may be prefetched when their links come into view. Images stay lazy.

### 5.3 Navigation rules (D-062, FR-GLB-11)
Every listed address opens directly and on refresh, because each one is a pre-rendered page (D-135).

| Change | What happens |
|---|---|
| **Page navigation** (between sections, or to and from a project or trip page) | Update the page title, description and **canonical address** · move focus to the main heading and announce the new page · add **one history step** · send the *page viewed* announcement (D-092; counting deferred, D-147) |
| **Anchored-entry state** (opening or closing a case study or build-log entry) | Update only the **fragment** · keep the containing page's title and canonical address · **no** history step, no page view (FR-TL-02) |
| **Direct fragment navigation** (shared link, refresh, in-app link) | Open the containing page, then reveal and expand the entry, scroll to it and move focus to it |
| **Back and forward** | Each history step remembers its full address, including the fragment. Going back or forward restores that page with the same entry open and the same scroll position. |
| **Unknown address** | Serve the 404 view with a real HTTP 404 status, marked not-for-indexing |

### 5.4 No-script fallback (D-063, FR-GLB-12)
D-063's minimum stays: without scripts, visitors always get your name, one line, contact links and the
résumé link, so J3 works. With pre-rendered pages they also see each page's content; behaviour such as
tidy mode and opening entries needs scripts.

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
- **Every release (v1 and later):** **NFR-PERF-01's launch gate** (lab LCP and CLS, plus the
  responsiveness checks it defines) **blocks the release** if it fails. Its real-user INP target is
  monitored after launch. **NFR-PERF-02** (≤ 1 MB) is an optimisation target: measured and recorded, never blocking.

## 9. Where later features connect (D-069)
Nothing here is built in v1.

| Feature | How it connects | Boundary |
|---|---|---|
| **Editor dashboard** | Writes the content contract into the content store, then runs the **same pipeline and checks** | Never writes public output directly. Sign-in exists only for the dashboard; the public site has no accounts. |
| **Guestbook** | A separate service used by one isolated app module | Notes are stored apart from authored content (D-058). If it fails, the rest of the site is unaffected. How approved notes appear is decided when that release is planned. |
| **Analytics** (deferred, D-147) | One isolated, removable app module that listens to the *page viewed* announcement (D-092) | Must meet NFR-PRIV-01 as written. Deferred to a later release with D-039. |
| **Films** | Trips gain an external video reference with an explicit list of supported providers (D-152) | Hosting is external (D-152); the provider is open question Q-4 in STATUS. |

## 10. Settled in Step 10
- **Data loading** (D-068): resolved by D-142, see §5.2.
- **Hosting fallback** (D-062): no fallback that sends every address to the app. Listed addresses are
  pre-rendered, and unknown ones get `404.html` with an HTTP 404 (D-136, D-143).
- **Tools:** chosen in D-135 to D-149, see [../tech/evaluation.md](../tech/evaluation.md).
- **Not decided in Step 10:** video hosting for Films (§9), a later release. In M1, D-152 settled that it's
  external; which provider stays open question Q-4 in [../STATUS.md](../STATUS.md).
