/**
 * Lighthouse CI (D-146, NFR-PERF-01; evaluation.md §10). Run by `npm run perf:lighthouse`.
 *
 * It audits the built site (out/) through the static test server, which behaves like Vercel, in Playwright's
 * Chromium (so nothing else is downloaded). Lighthouse's default mobile profile is the NFR-PERF-01 test
 * profile: mid-range Android phone emulation (Moto G Power class) with simulated slow-4G-class throttling,
 * a cold cache on every run.
 *
 * BLOCKING (error): the lab launch gate, on every canonical page:
 *   LCP <= 2.5 s, CLS <= 0.1, and the lab blocking-time proxy (total blocking time) <= 200 ms.
 * NOT MEASURED, NOT GATED: INP. Lighthouse cannot measure it; it is a post-launch real-user target.
 * Lighthouse's transfer weight is an independent report only (its trace can end before the delayed prefetches,
 * so it is not the NFR-PERF-02 figure): the summary prints it, nothing asserts on it.
 *
 * NO UPLOAD: results are written to .lighthouseci/ on this machine only (target "filesystem"); neither the
 * temporary public storage nor an LHCI server is configured. The browser is started with every host except
 * 127.0.0.1 unresolvable, so the run cannot touch the network (the sample photos point at example.com; they
 * simply do not load in the lab).
 */
const fs = process.getBuiltinModule('node:fs');
const path = process.getBuiltinModule('node:path');
const { createRequire } = process.getBuiltinModule('node:module');
const { chromium } = createRequire(__filename)('@playwright/test');

const PORT = Number(process.env.MYSPACE_LIGHTHOUSE_PORT ?? 4174);
const RUNS = Number(process.env.MYSPACE_LIGHTHOUSE_RUNS ?? 3);

/** The canonical pages: the five sections, every project and every trip, from the data the pipeline published. */
function canonicalPaths() {
  const file = path.join(process.cwd(), '.generated/public/site.json');
  let site;
  try {
    site = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    throw new Error(
      '.generated/public/site.json is missing. Run "npm run publish" before the Lighthouse check.',
    );
  }
  return [
    ...Object.values(site.sections).map((section) => section.path),
    ...site.projects.map((page) => page.meta.path),
    ...site.trips.map((page) => page.meta.path),
  ];
}

module.exports = {
  ci: {
    collect: {
      url: canonicalPaths().map((p) => `http://127.0.0.1:${PORT}${p}`),
      numberOfRuns: RUNS,
      chromePath: chromium.executablePath(),
      startServerCommand: `node scripts/test-server/server.mjs --port ${PORT}`,
      startServerReadyPattern: 'test server: http',
      startServerReadyTimeout: 30000,
      settings: {
        // The default (mobile) form factor, throttling and emulation are the NFR-PERF-01 test profile.
        chromeFlags: [
          '--headless=new',
          '--no-sandbox',
          '--disable-gpu',
          '--disable-dev-shm-usage',
          // Nothing but this machine: every other host fails to resolve.
          '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
        ].join(' '),
        onlyCategories: ['performance'],
      },
    },
    assert: {
      // The median run of each page decides.
      aggregationMethod: 'median-run',
      assertions: {
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
        'total-blocking-time': ['error', { maxNumericValue: 200 }],
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: '.lighthouseci',
    },
  },
};
