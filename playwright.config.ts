import { defineConfig, devices } from '@playwright/test';

// Browser checks (T7): end-to-end, accessibility and the NFR-PERF-02 measurement, in Chromium, against the
// built site (out/) served by the static test server, which behaves like Vercel (scripts/test-server).
// Run `npm run publish` first: the tests read out/ and .generated/public/site.json.
//
// Two projects share one server:
//   chromium  the end-to-end and accessibility tests, and the tests of the measurement tool itself (blocking)
//   weight    the NFR-PERF-02 report for Home: advisory, one test at a time so nothing else loads the machine
const PORT = Number(process.env['MYSPACE_TEST_PORT'] ?? 4173);
const ORIGIN = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  outputDir: 'test-results',
  use: {
    baseURL: ORIGIN,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node scripts/test-server/server.mjs --port ${PORT}`,
    url: `${ORIGIN}/`,
    // Never reuse a server someone else started: it might serve another build.
    reuseExistingServer: false,
    timeout: 30_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
  projects: [
    {
      name: 'chromium',
      testMatch: ['e2e/**/*.spec.ts', 'perf/**/*.fixtures.spec.ts'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'weight',
      testMatch: ['perf/**/*.weight.spec.ts'],
      fullyParallel: false,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
