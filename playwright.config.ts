import { defineConfig, devices } from '@playwright/test';

// Config only (T1). No browsers are downloaded here; T7 adds the static
// test server (webServer) and the end-to-end tests.
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
