import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { PIXEL } from '../e2e/support/test.ts';
import { repoRoot } from '../e2e/support/site.ts';
import { BUDGET_BYTES, measureFirstVisit } from './measure.ts';
import { formatMeasurement } from './report.ts';

/**
 * NFR-PERF-02: Home's first-visit weight, measured as evaluation.md §6 describes, at a phone width (390 px)
 * and a desktop width (1366 px), through the test server that serves out/ the way Vercel does.
 *
 * ADVISORY (D-082): the byte total is reported and never fails the build. What does fail is the D-142
 * behaviour the window depends on: the four section prefetches must all happen and finish with HTTP 200
 * (`PrefetchError`). The report goes to the console, to the test report and to `test-results/nfr-perf-02/`.
 *
 * Photos are external (D-152). Here the photo host is answered locally with a 70-byte stand-in, so photo bytes
 * in this figure are the stand-in's, not a real photo's: the real total needs real photo addresses (staging).
 */

const SECTION_ROUTES = ['/workbench', '/timeline', '/beyond-work', '/whats-next'];
const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1366, height: 768 },
] as const;

for (const { name, width, height } of VIEWPORTS) {
  test(`Home's first visit at ${width} px (${name})`, async ({ browser, baseURL }, testInfo) => {
    test.setTimeout(120_000);
    const measurement = await measureFirstVisit(browser, {
      url: `${baseURL}/`,
      viewport: { width, height },
      prefetches: SECTION_ROUTES.map((route) => ({ route })),
      prepare: async (context) => {
        await context.route(
          (url) => url.hostname === 'example.com',
          (route) => route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }),
        );
        // Anything else outside the test server would be real network: refuse it.
        await context.route(
          (url) =>
            /^https?:$/.test(url.protocol) && !['example.com', '127.0.0.1'].includes(url.hostname),
          (route) => route.abort('blockedbyclient'),
        );
      },
    });

    const report = formatMeasurement(measurement);
    console.log(`\n${report}\n`);
    await testInfo.attach(`nfr-perf-02-${width}.txt`, { body: report, contentType: 'text/plain' });
    const folder = path.join(repoRoot, 'test-results', 'nfr-perf-02');
    mkdirSync(folder, { recursive: true });
    writeFileSync(path.join(folder, `${width}.txt`), `${report}\n`);
    writeFileSync(path.join(folder, `${width}.json`), `${JSON.stringify(measurement, null, 2)}\n`);

    // The method worked: the page, scripts, styles and all four prefetches were seen.
    expect(measurement.hops.some((hop) => hop.resourceType === 'Document')).toBe(true);
    expect(measurement.hops.some((hop) => hop.resourceType === 'Script')).toBe(true);
    expect(measurement.prefetchesDoneAt).toBeDefined();
    for (const route of SECTION_ROUTES) {
      expect(measurement.prefetchBytes[route], `${route} prefetch bytes`).toBeGreaterThan(0);
    }
    expect(measurement.failed, 'failed requests').toEqual([]);

    // Advisory: over the target is a note in the report, never a failure (D-082).
    if (measurement.budget.over) {
      testInfo.annotations.push({
        type: 'advisory',
        description: `Home's first visit is ${measurement.totalBytes} B, over the ${BUDGET_BYTES} B target (NFR-PERF-02, not a gate).`,
      });
    }
  });
}
