# M1 verification record

> **Status:** Local part done · **Planning step:** M1 (Phase D, local, D-154) · **Last updated:** 2026-12-14
>
> **Change notes**
> - 2026-12-14: Created. Results of the local part of the M1 verification list
>   ([../tech/evaluation.md](../tech/evaluation.md) §14), checked on `develop` at `82033a5`. The Vercel part
>   waits for M5 (D-154).

The results for [../tech/evaluation.md](../tech/evaluation.md) §14, split as D-154 sets out: the local part
now, and the Vercel part at M5. Item numbers follow §14.

**Checked against:** `develop` at `82033a5`, on macOS, with Node 26.15.0 and npm 11.21.3. The full suite
passed there (189 s): 904 unit tests; the workflow guard; publish with 0 errors and 0 warnings; 191 browser
tests with 1 expected skip; the page-weight report; and Lighthouse. On GitHub, both workflows passed for the
same commit: `checks` (run 49332502882) and `content-build` (run 49332503678), where `build` passed and
`deploy-staging` was skipped, as D-154 intends.

## Local part: results
| § 14 item | Result | Evidence |
|---|---|---|
| 1 · Tool versions | **Pass** (versions recorded) | See [Versions](#versions). Node 26.15.0 is the current LTS. The plan terms and Hobby eligibility move to M5. |
| 3 · Prebuilt output, the token-free part | **Pass** | `scripts/ci/build-output.mjs` wrote `.vercel/output` with 55 static files and no token. Its config has the clean-address redirects (308), the `vercel.json` headers, a 404 error step and no rewrite. On GitHub, the `build` job made and uploaded it with no secret. The deploy itself moves to M5. |
| 4 · No Google and no OIDC | **Pass** | Outside the docs, "id-token" and "Google" appear only in the guard and its tests, and in comments saying there are none. Nothing in the lockfile comes from Google. `sharp` is installed only as Next.js's optional dependency: see [Notes](#notes). |
| 5 · Credentials | **Pass** | The guard passes on the real workflows and failed on each of five planted violations, which were copies, never committed: the token in `build` (token-scope, secrets-scope); `id-token: write` (id-token); a deploy that a manual run could start (deploy-shape); the token passed as `--token` (token-form); a Google auth step (google). Only `deploy-staging` references the token. There's no production token or workflow. |
| 6 · Sessions and worktrees (D-116, D-131) | **Pass** | Throughout `PCR-m1_foundations`, each task had one branch, one worktree and one agent. QA reviewed each exact commit, read-only, in a detached worktree. Worktrees were removed after their merges, and every branch was kept. See [pcr/PCR-m1_foundations.md](pcr/PCR-m1_foundations.md). |
| 7 · The static export, against the local test server | **Pass** | See [Routes](#routes). |
| 9 · Prefetch and measurement, without the HTTP/2 or HTTP/3 accounting | **Pass** | See [Prefetch and performance](#prefetch-and-performance). |

## Vercel part: at M5 (D-154)
Not run yet. All of these happen on the real deployment, before the release gate:
- **Item 1:** Vercel's plan terms and Hobby eligibility.
- **Item 2:** the Ignore Build Step setting with `--prebuilt`.
- **Item 3:** the prebuilt deploy itself.
- **Item 7:** run again on Vercel.
- **Item 8:** sign-in on the protected preview, and `noindex`.
- **Item 9:** how `encodedDataLength` counts headers over HTTP/2 or HTTP/3.
- **Item 10:** external images on staging.

## Versions
| Tool | Version |
|---|---|
| Node · npm | 26.15.0 (`.nvmrc`: 26) · 11.21.3 |
| next · react · react-dom | 16.5.1 · 19.3.1 · 19.3.1 |
| typescript · sass | 6.0.3 · 1.109.0 |
| zod · unified · remark-parse · remark-frontmatter · remark-directive · yaml | 4.6.7 · 11.0.5 · 11.0.0 · 5.0.0 · 4.0.0 · 2.9.1 |
| vitest · @playwright/test · @axe-core/playwright · @lhci/cli | 5.1.2 · 1.66.0 · 4.14.1 · 0.17.0 |
| dependency-cruiser · eslint · prettier | 18.9.1 · 9.39.5 · 3.10.2 |
| vercel (deploy job only) | 69.1.0 |

`npm outdated` lists four newer versions:
- **New majors:** typescript 7.0.2 and eslint 10.17.0.
- **Patches:** `@types/react` 19.3.4 and prettier 3.10.3.

None is needed for M1. Upgrades are proposed separately (D-149).

## Routes
The test server serves `out/` using the same Build Output routes that the deployment gets.

| Request | Status |
|---|---|
| `/`, `/workbench`, `/timeline`, `/beyond-work`, `/whats-next` | 200 |
| `/projects/sample-project-featured`, `-learning`, `-drawer`, `/trips/sample-trip` | 200 |
| `/nope`, `/projects/not-listed`, `/trips/not-listed` | **404**, with the 404 page and `noindex` |
| `/trips` | 404: D-065 has no trips index |
| `/timeline.html`, `/timeline/`, `/index.html`, `/projects/` | 308, to the clean address |

**Headers:** every response carries `X-Content-Type-Options`, `Referrer-Policy` and `X-Frame-Options`.

**Covered by the suite:**
- Every canonical page returns 200, directly and on refresh.
- Five unknown addresses return a real 404, with no redirect.
- Back and forward restore each page and its fragment.
- Every page shows all its content with JavaScript off.
- axe finds no accessibility violations on any page, at 390 px or 1366 px wide.

## Prefetch and performance
**Prefetch:**
- Tabs and links make no request on view, on hover or after scrolling.
- Home's trigger fires once after load, using `requestIdleCallback` with a 2000 ms timeout.
- When the browser stays busy, the timeout fires the prefetch.
- Without `requestIdleCallback`, a fixed 1 s timer fires it.
- It doesn't run again when Home is reopened, and no other page starts it.

**The measurement fixtures:**
- A redirect fixture: each hop is counted exactly once, and the total matches the fixture.
- A failing-request fixture: counted under the failed-request rules.
- Cached responses count as 0 bytes.
- Images below the first screen are listed as look-ahead.
- Resource Timing is reported as a diagnostic only.

**NFR-PERF-02:** Home's first visit, at both 390 px and 1366 px wide, is **152.6 kB** against the 1000 kB
target. It covers the four section prefetches, each identified by its path.

**Lighthouse** (3 runs per page, worst run shown):

| Page | LCP | CLS | Blocking time |
|---|---|---|---|
| Every section, project and trip page | ≤ 754 ms (limit 2500) | 0 (limit 0.1) | 0 ms (limit 200) |

## Notes
- **`sharp` in `node_modules`:** Next.js lists `sharp` as an optional dependency, so `npm ci` installs it.
  mySpace never imports it, and images are `unoptimized` (D-152, `next.config.ts`), so nothing processes
  media. Leaving out optional dependencies would also drop platform binaries the build needs. No change is
  proposed.
- **`/_not-found` and `/404` return 200.** Both are files Next.js's export writes, and they show the 404 page
  with `noindex`. Neither is in the sitemap, and no link points to them. Unknown addresses still get a real
  404. The M5 check on Vercel looks at them again. For the backlog: drop the two files from the output if
  they're still served as 200 on Vercel.
- **The skipped browser test is expected:** the photo-space check has nothing to measure on `/whats-next`,
  because its sample data has no photos.
