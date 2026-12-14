# Technology evaluation

> **Status:** Approved · **Planning step:** 10 · **Last updated:** 2026-12-14
>
> **Change notes**
> - 2026-12-11: Stub created in Step 0 (D-017).
> - 2026-12-12: Filled in after Step 10 was approved (D-134 to D-149), including the owner's senior-engineering review and its follow-up corrections.
> - 2026-12-13: M1 (D-150 to D-152): photos are external URLs, so sharp, exifr and Google Drive are removed (§4, §9, §13); deploys use a token-free build output (§7); CI credentials rewritten for GitHub Free (§8); the M1 verification list updated (§14); §15 extended.
> - 2026-12-14: D-154: §14 split into a local part (M1) and a Vercel part (M5); §7 staging starts at M5; §15 lists D-105 and D-143 as partly superseded.
> - 2026-12-14: §14 links to the M1 verification record (local part done).

The tools that build, check, host and run mySpace, and why. The decisions are in
[decisions.md](../decisions.md) (D-134 to D-149, revised in M1 by D-150 to D-152). Choosing tools doesn't authorise code: M1 starts only
when the owner says so (D-011). Exact versions and current plan terms are confirmed in M1 (§14).

## 1. How tools were evaluated (D-134)
- **Gate first:** a tool is dropped if it would break an approved requirement or decision.
- **Then compare** the tools that pass by: familiarity, performance, accessibility, the tool's health,
  cost, and how easy it is to switch away.

## 2. App stack, page model and routes (D-135, D-136, D-137)
| Area | Choice | Alternatives considered |
|---|---|---|
| Language and framework | **TypeScript + Next.js (App Router), static export only** | TypeScript with React + Vite, Preact + Vite, Svelte + Vite, or Angular |
| Page model | **Pre-rendered static pages with navigation in the browser** (supersedes D-061) | Next.js as a pure single-page app; React + Vite to keep D-061 exactly |
| Router | **App Router**, with D-062's rules in the Navigation module | Pages Router |

**Static export rules:**
- **Not allowed:** request-time rendering, middleware, ISR, server routes (apart from GET routes pre-built
  at build time), the Next image optimiser, Cache Components and Partial Prefetching.
- **Route generation:** every published project and trip page is listed and generated at build time with
  `generateStaticParams`, from the pipeline's published data. Those dynamic routes set
  `dynamicParams = false`, so an unlisted path never triggers request-time rendering. It isn't in the
  output, so it gets the 404. Section pages are static routes.
- **Unknown addresses** get the exported `404.html` with a **real HTTP 404 status**. There's **no
  catch-all rewrite to the app** (D-136, FR-GLB-09).

**What D-136 changes and keeps:**
- **Kept from D-061:** smooth tab switching, and state carried across tabs by a root layout that never
  reloads.
- **Gained:** search engines get each page's own HTML; without scripts, visitors see the pre-rendered
  pages (meets and exceeds D-063); unknown addresses return a real 404.
- **Unchanged:** previews use one card (D-043); D-062's navigation rules and D-065's addresses.

**Routing (D-137):** App Router folders map to D-065's addresses. The Navigation module adds D-062's
rules: moving focus and announcing the page, sending the *page viewed* announcement, and changing only
the fragment, with no history step, for anchored entries.

## 3. Styling (D-138)
| Choice | Alternatives considered |
|---|---|
| **SCSS Modules**, design tokens as CSS custom properties, fonts with `next/font/local` trimmed to Latin (D-072) | Plain CSS Modules; earlier, Tailwind and CSS-in-JS |

Sass is for helpers only: the breakpoint, reduced motion, focus, scrap rotation. Never for design values,
which stay CSS custom properties (D-070).

## 4. Content pipeline (D-139, D-140, D-152)
| Area | Choice | Alternatives considered |
|---|---|---|
| Entry files | **Markdown with YAML front matter**, one file per entry | MDX (breaks D-044 and D-094); YAML only |
| Parsing | **unified/remark** with **remark-frontmatter** and **remark-directive** (`:::` blocks) | — |
| Schemas | **Zod**, authoritative | Valibot; JSON Schema + Ajv |
| Photos | **External URLs**, checked but never downloaded or processed (D-152, superseding D-141's sharp and exifr) | Private Drive originals processed with sharp and exifr (D-141, D-145) |

- **Parse, then validate.** Each file becomes a structured tree first. Contract-specific parsing and
  validation runs on that tree: required prose headings, supported blocks and their fields. **No regular
  expressions are used to validate blocks.** The templates become ready-to-copy files in M1 (D-057).
- **Zod is the authoritative publishing validator.** A JSON Schema export gives the future dashboard the
  structural contract, as far as JSON Schema can express it (D-058). Cross-entry rules, publishing rules
  (D-055) and custom checks stay authoritative in the pipeline, and JSON Schema doesn't reproduce them.
  The export **fails, or lists explicitly, any Zod feature it can't represent**. Nothing is silently
  dropped.
- **Photos (D-152):** the pipeline checks each photo reference (valid HTTPS URL, not a known sharing page,
  alt text unless decorative) and puts the URL in the page. It has **no media stage**: nothing is
  downloaded, resized or stripped, and hosts don't need to be reachable during a build. The owner prepares
  photos before publishing them (NFR-PRIV-03). Images load lazily, except the hero.

## 5. Data loading and prefetch (D-142)
| Choice | Alternatives considered |
|---|---|
| **Per page, plus a deliberate background prefetch** | All at once; on demand only |

- Each page carries only its own data. **Home loads only its own data at first.**
- **The navigation tabs don't use default viewport prefetching.**
- **The four other sections' page data is prefetched automatically after Home's `load` event**, by a
  deterministic trigger in the Data access module's prefetch policy:
  - where `requestIdleCallback` is supported: called on `load` with **`{ timeout: 2000 }`**. It runs at the
    first idle period or, at the latest, when the timeout fires. Like any task, it can still be delayed by
    a long task already running on the main thread.
  - where it isn't supported (feature detection, not browser name): a fixed **1 s** `setTimeout` after
    `load`.
  - always the same four routes, in the same order.
- **The trigger doesn't guarantee the prefetches fall inside any tool's "load finished" point.** The
  NFR-PERF-02 measurement waits for them explicitly (§6).
- Project and trip pages may be prefetched when their links come into view.
- Images stay lazy and are never fetched by data prefetching.
- The data travels inside each page's files, not as separate published data files. D-059's and D-064's
  rules stay: only published content is public, and verify scans everything that's output.

## 6. NFR-PERF-02 measurement (D-142, D-146)
NFR-PERF-02 stays an **advisory** target (≤ 1 MB), reported at every release and never blocking (D-082).

**What "compressed transfer" means:** the transferred bytes Chrome reports for each request hop
(`encodedDataLength`): the response headers as received, plus the encoded (compressed) response body. It
excludes the bytes of the request sent, and TLS and transport overhead. How it counts header bytes over
HTTP/2 or HTTP/3 is confirmed in M1.

**The window:** the initial Home visit, empty cache, no scrolling or interaction. It starts at navigation
start and ends only after the load event, then all four section prefetches completing, then **2 s with no
network activity**. Requests caused by later navigation or interaction are excluded (requirements.md,
NFR-PERF-02).

**Method (Playwright, Chromium, Chrome DevTools Protocol). This is the authoritative measurement.**
1. **Setup:** a fresh browser context (empty cache, no service worker). Viewport 390 px wide for the
   mobile figure and 1366 px for desktop. No scrolling, no input. A DevTools Protocol session with
   `Network.enable` is opened **before** navigating.
2. **Recording, per request hop.** Each hop is keyed by **`requestId` + hop index**, because Chrome reuses
   a `requestId` across redirects.
   - `Network.requestWillBeSent` without `redirectResponse` opens hop 0.
   - Each later `requestWillBeSent` **with** `redirectResponse` closes the current hop as a redirect (bytes
     from `redirectResponse.encodedDataLength`) and opens the next hop.
   - `Network.responseReceived` records the final hop's status and whether it came from a cache.
   - `Network.dataReceived` accumulates each hop's `encodedDataLength`.
   - `Network.loadingFinished` closes the final hop with its `encodedDataLength`.
   - `Network.loadingFailed` closes the final hop as failed.
   - Hops that start after the window ends are ignored.
3. **Identifying the four section prefetches:** by path, as the page-data file for `/workbench`,
   `/timeline`, `/beyond-work` or `/whats-next` under Next.js's export naming (confirmed in M1), and by
   the prefetch request headers Next.js sends.
4. **Ending the window:** wait for the `load` event, then `loadingFinished` with HTTP 200 for **all four**
   prefetches (each within 15 s), then **2 s with no request in flight and none started**, tracked from
   the events above, **not** Playwright's built-in network-idle check.
5. **Counting:**
   - **Each hop is counted exactly once:** a redirect hop from its `redirectResponse.encodedDataLength`,
     the final hop from `loadingFinished.encodedDataLength`. Redirect bytes are neither lost nor counted
     twice.
   - **Cached responses** (memory, disk or prefetch cache) count 0 bytes and are listed. With an empty
     cache any that appear are flagged.
   - **Failed requests** (`loadingFailed`, or a final status of 400 or above) are listed separately and
     included in the total. A failed hop with no `loadingFinished` counts the sum of its `dataReceived`
     bytes, plus any redirect hops before it. A 4xx or 5xx response that finishes loading counts its
     `loadingFinished` bytes.
   - **Images** are matched to their elements. One whose element doesn't overlap the first screen when
     the window ends is excluded and listed as "look-ahead".
   - Totals are split by category, with the four prefetches shown separately.
6. **What blocks and what doesn't:**
   - **D-142's behaviour is a normal blocking test.** If the four prefetches don't happen, don't complete,
     or the tabs prefetch on view, the test fails.
   - **The byte total is advisory.** It drives the D-067 warning and is recorded at each release.
7. **Diagnostic cross-check, with no pass/fail threshold:**
   - Resource Timing's `transferSize` isn't comparable to the CDP figure: it's the encoded body plus a
     fixed 300-byte stand-in for headers, or 0 when cached. **There's no agreement threshold on total
     transfer.**
   - To compare like with like, the report puts Resource Timing's `encodedBodySize` next to the sum of
     CDP's `dataReceived` bytes for each request's final hop, and lists the differences.
   - **Limitations:** neither side includes the bodies of redirect hops; CDP's `dataReceived` can include
     small framing differences; Resource Timing reports 0 for cached entries. Everything is same-origin
     (self-hosted fonts, no third parties), so no timing-allow headers are needed.
   - Differences are investigated, never used to change the authoritative CDP total.

**Lighthouse CI** gives an independent weight report. Its trace can end before the delayed prefetches,
so its weight figure isn't the NFR-PERF-02 figure.

## 7. Hosting (D-143)
| Choice | Alternatives considered |
|---|---|
| **Vercel, Hobby plan, with conditions** | Cloudflare (first recommended); Netlify; GitHub Pages |

- **Static files only.** Vercel serves the generated static route files directly, and serves the
  generated `404.html` with an **HTTP 404** for unknown paths. **No catch-all rewrite to the app.** Clean
  addresses without `.html` are configured and checked in M1. No Vercel server features (D-024, D-069).
- **Deploys** come from GitHub Actions (D-150). The `build` job produces Vercel's prebuilt output
  (`.vercel/output`) **without the token**, so `vercel.json`'s clean addresses, headers and real 404 reach
  it. The `deploy-staging` job only uploads that output with `vercel deploy --prebuilt`: it installs just the
  Vercel CLI without lifecycle scripts and runs no app code. **To verify in M1:** whether the token-free
  output comes from `vercel build` with a non-secret `.vercel/project.json` made from repository variables,
  or from a committed script that writes the Build Output config directly. Vercel's own Git deployments are
  off (`git.deploymentEnabled: false`).
- **Staging (D-105; from M5, D-154):** a protected preview from `develop`, at its Vercel address, with no custom staging
  domain and with `noindex`. Headers come from Vercel's config.
- **Eligibility:** Hobby is for personal, non-commercial use. It's confirmed before production use, and
  the current terms are rechecked in M1. If the portfolio's use becomes commercial, the plan or the host is
  reassessed (an owner decision).

## 8. Repository, CI, deployments and credentials (D-144, D-150)
A private GitHub repository on **GitHub Free**, with automatic branch deletion off (D-117), and GitHub
Actions. The full suite (D-120) runs on every branch. Alternatives considered: GitLab; the host's own
builds; GitHub Pro with environment secrets (D-150).

A private repository on GitHub Free has no environments or environment secrets, so **none are used**
(D-150, partly superseding D-144).

| Workflow · job | Runs on | Does | Credentials |
|---|---|---|---|
| `checks.yml` · checks | Every branch | The full suite with fixtures and deterministic tests | **None** |
| `content-build.yml` · `build` | Pushes to `develop` and `main`; manual runs | check → resolve → build → verify for the source chosen by D-151, then the token-free prebuilt output (§7), uploaded as the `site` artifact | **None** |
| `content-build.yml` · `deploy-staging` | Only a push to `develop`, after `build` succeeds | Checks the ref and event, downloads that run's `site` artifact, `vercel deploy --prebuilt` | **`VERCEL_TOKEN_STAGING`** (repository secret) |
| Production deploy | — | **None before the v1 release** (D-104) | **No production token** before v1 |

- **Residual risk, accepted for M1 (D-150):** a repository-level secret isn't technically limited to one
  branch, workflow or job. A workflow added or changed on any pushed branch could read it if written to.
- **Compensating controls (detective, not a hard boundary):** a full-suite guard fails if any job other than
  `deploy-staging` references the token; QA reviews every change under `.github/`; the repository stays
  private with write access limited to trusted contributors; staging stays behind Vercel Deployment
  Protection.
- **No Google credentials and no OIDC:** no job requests `id-token: write` for media, and a guard fails if
  one does without an approved reason.
- A manual run never deploys: `deploy-staging` runs only for a push to `develop`.
- Every action is pinned to a commit hash.
- Production deployment and its credential protection are decided by the owner at the v1 release (D-107).

## 9. External media (D-152)
| Choice | Alternatives considered |
|---|---|
| **Photos hosted externally, referenced by public HTTPS URL** | Private Google Drive originals through the Drive API with Workload Identity Federation (D-145, superseded) |

- **No media infrastructure:** no Google Cloud project, service account, Drive API, federation, download,
  processing or checksum cache. No replacement storage provider or media service.
- **Checks:** valid URL syntax, HTTPS only, no unsafe schemes, no known sharing-page links, alt text unless
  decorative. Hosts are never contacted during CI; tests use deterministic fixtures and mocked responses.
- **Rendering:** a plain image element (or Next.js Image set to unoptimized) pointing at the external URL.
  Photo slots have fixed shapes (D-080), so no width or height fields are needed. Non-hero images load
  lazily; the hero loads eagerly with high fetch priority.
- **The owner's responsibility (NFR-PRIV-03):** remove location and device data, size and compress, use a
  direct image address and keep it stable.
- **Trade-offs:** host availability and URL stability; photo size affects LCP; the host sees visitor
  requests; mySpace can't strip metadata from files it never processes.
- **Videos:** none in v1. When films arrive they're external, with an explicit provider list (Q-4).

## 10. Quality tools and performance checks (D-146)
| Tool | Used for |
|---|---|
| Vitest | Unit tests |
| Playwright (Chromium) | Content-only check, D-062 navigation, HTTP status checks, the authoritative NFR-PERF-02 measurement (§6) |
| axe-core | Accessibility checks |
| Lighthouse CI | NFR-PERF-01's blocking lab checks, and an independent weight report |
| dependency-cruiser | Module boundaries (D-085, D-094) |
| ESLint, Prettier, strict TypeScript | Code quality |

Alternatives considered: Jest + ESLint boundary rules.

**Performance checks follow NFR-PERF-01 exactly as approved:**
- **Blocking lab checks:** LCP ≤ 2.5 s and CLS ≤ 0.1 on every section page, cold cache, test profile.
- **Responsiveness**, as NFR-PERF-01's launch gate defines it: the lab blocking-time proxy (≤ 200 ms),
  reported by Lighthouse CI, plus a recorded manual interaction test (tidy toggle, opening a case study,
  the tabs).
- **Lighthouse doesn't measure INP**, and no lab figure stands in for it. **INP ≤ 200 ms at the 75th
  percentile is a post-launch real-user target, not a launch or release gate.**
- With analytics deferred (D-147), the site itself collects no real-user INP. Public Chrome UX Report data,
  if traffic is enough, needs nothing on the site. This is reviewed with D-039 after launch.

## 11. Analytics (D-147)
- **No analytics in v1.** NFR-PRIV-01 is unchanged. D-039 is deferred to a later release, with its group
  chosen at the post-launch review (D-112).
- The analytics module boundary (D-069) and the announcements interface (D-092) stay. Navigation still
  sends *page viewed* and *entry opened*; nothing listens in v1.
- Future analytics must meet NFR-PRIV-01 as written, or the owner decides otherwise.
- **Considered and withdrawn:** Vercel Web Analytics. It's cookie-free, but it identifies visitors with a
  hash derived from the incoming request and discards the visitor session after 24 hours. That's
  short-lived identification, **not** guaranteed anonymous data. On Hobby, collection also pauses after a
  grace period once the monthly limit is exceeded. Other options considered: Plausible; self-hosted Umami.

## 12. Sessions, runtime and package manager (D-148, D-149)
- **Sessions:** Claude Code's built-in tools for starting sessions and messaging between them. Its
  worktree features are used only where they keep D-116 and D-131; otherwise plain `git worktree`.
  Alternative considered: the owner relaying messages by hand.
- **Runtime:** Node's current LTS release. **Package manager:** npm, with a committed lockfile.
  Alternative considered: pnpm. Exact versions are locked in M1.

## 13. Facts checked (2026-12-12)
- **Next.js static export:** the App Router is supported and server components run at build time.
  Request-time data, middleware, headers set by Next, ISR, and dynamic routes with `dynamicParams: true`
  aren't supported. Cache Components and Partial Prefetching must be off. `next/image` needs a custom
  loader. Default `<Link>` prefetching can't be assumed to match D-142.
  <https://nextjs.org/docs/app/guides/static-exports>
- **Vercel Hobby:** personal, non-commercial use. Vercel Authentication protects preview deployments; the
  live domain is public. Previews from branches other than the live one get `noindex`, unless a custom
  domain is attached. <https://vercel.com/docs/deployments/deployment-protection> ·
  <https://vercel.com/kb/guide/are-vercel-preview-deployment-indexed-by-search-engines>
- **Deploying from CI:** `vercel pull`, `vercel build`, `vercel deploy --prebuilt`, with
  `git.deploymentEnabled: false`. <https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel>
  (Revised in M1: `vercel pull` needs the token, so the build output is produced without it; §7.)
- **GitHub Free, private repositories (checked 2026-12-13):** environments, environment secrets and
  deployment branch policies aren't available, which led to D-150.
  <https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments>
- **Vercel Web Analytics:** request-derived visitor hash, visitor session discarded after 24 hours;
  collection pauses after a grace period on Hobby once the limit is exceeded.
  <https://vercel.com/docs/analytics/privacy-policy> ·
  <https://vercel.com/docs/analytics/limits-and-pricing>

## 14. M1 verification list
**Split by D-154.** Staging is deferred to M5, so the list runs in two parts:
- **In M1, locally:** items 4, 5 and 6; item 7 against the local test server, which serves the export the
  way `vercel.json` configures Vercel (clean addresses, real 404, no rewrites); item 9, except the HTTP/2 or
  HTTP/3 header accounting; the current tool versions in item 1; and the token-free prebuilt output in
  item 3, as far as the `build` job makes it.
- **At M5, on Vercel, before the release gate:** Hobby eligibility and plan terms (item 1); item 2; the
  prebuilt deploy itself (item 3); item 7 again on the real deployment; item 8; the header accounting in
  item 9; and item 10.

Results: [../process/m1-verification.md](../process/m1-verification.md).

1. The exact current tool versions and plan terms, including **Hobby eligibility**.
2. Whether Vercel's Ignore Build Step setting affects `--prebuilt` deployments, with Git deployments off.
3. **Prebuilt output (D-150):** the `build` job produces the prebuilt output without the token, and it
   deploys with clean addresses, headers and a real 404, with `vercel.json`'s settings in effect. The
   Vercel CLI installs and runs in `deploy-staging` without lifecycle scripts.
4. **No Google and no OIDC (D-150, D-152):** no Google credentials, APIs, variables or authentication
   steps anywhere; no job requests `id-token: write`; no media download or processing stage.
5. **Credentials:** checks jobs have no credentials. Only `deploy-staging` references the staging token, and
   the guard catches a seeded violation. A manual run doesn't deploy. There's no production token before
   v1.
6. Claude Code's session messaging and worktree behaviour, checked against D-116 and D-131.
7. **The real static export on Vercel:**
   - every section, project and trip route returns **HTTP 200**, directly and on refresh
   - an **unknown path**, including `/projects/<unlisted>`, returns **HTTP 404** with the 404 page, tested
     on the status code, not just the screen
   - no catch-all rewrite exists
   - clean addresses work
   - D-062 navigation, including back and forward
   - the no-script behaviour
8. **Staging privacy:** the protected preview needs sign-in, sends `noindex`, and any stable staging
   address keeps both.
9. **Prefetch and measurement:**
   - the tabs don't prefetch on view
   - the four section prefetches fire on the deterministic trigger: `requestIdleCallback` with
     `{ timeout: 2000 }`, and the 1 s fallback when it's forced off
   - the page-data file naming of the exported section routes is confirmed for the identification step
   - the CDP measurement captures all four prefetches; keys hops by `requestId` + hop index; counts a
     **redirect fixture** exactly once per hop, with the total matching the fixture's known size; counts a
     **failing-request fixture** under the failed-request rules; counts cached responses as 0; and
     confirms how `encodedDataLength` accounts for headers on the hosting's HTTP/2 or HTTP/3
   - the Resource Timing body-size comparison is produced, as a diagnostic only, with no threshold
   - images stay lazy, and look-ahead images are classified
   - Lighthouse CI runs NFR-PERF-01's blocking lab checks: LCP and CLS on every section page, plus the
     blocking-time proxy NFR-PERF-01 defines. **INP isn't measured or gated in the lab.**
   - NFR-PERF-02 is reported
10. **External images (D-152):** representative external image references render on staging when the
    owner supplies public HTTPS test URLs. Without them, fixture images use a reserved test domain, the
    slots show with alt text, and this item is recorded as "not run". Video isn't a v1 check.

## 15. Effect on earlier decisions and requirements
| Status | Items |
|---|---|
| **Superseded** | D-061, by D-136 · D-100, by D-145 · **In M1:** D-141, D-145 and D-056, by D-152 |
| **Partly superseded** | D-056, by D-145 (where originals are stored; privacy rules unchanged) · D-059 and D-064, by D-142 (wording about data files; rules unchanged) · D-099, by D-145 (originals not in the repository) · **In M1:** D-144, by D-150 (no environments, no Drive federation) · D-055 and D-099, by D-152 (media rules; no originals) · D-059, D-069 and D-097, by D-152 (no media stage) |
| **Clarified (M1)** | D-105 and D-113, by D-151 |
| **Partly superseded (M1, D-154)** | D-105 and D-143, by D-154 (staging and the Vercel checks move to M5) |
| **Deferred** | D-039, by D-147 |
| **Resolved** | D-068, by D-142 · D-057's file format, by D-139 · the D-062 hosting item, by D-136 |
| **Unchanged** | D-037 · D-062's rules · D-063 · D-065 · D-069 · D-082 · D-092 · D-104 · D-105 · D-107 · D-117 · D-120 · NFR-PERF-01 · NFR-PRIV-01 · every other decision |
| **Requirement wording** | NFR-PERF-02 (measurement window and transfer definition) · FR-GLB-09 (real 404) · FR-GLB-11 (page-view wording) · the release-gate note (clarification only) · **In M1:** NFR-PRIV-03, rewritten for external media (D-152) |
