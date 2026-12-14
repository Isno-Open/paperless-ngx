import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end test of the Connectors page against a real stack: the Paperless image built from
 * the commit under test and the published OpenPaperless service, both started by the
 * openpaperless-e2e workflow. Unlike upstream's e2e suite (src-ui/e2e), nothing is mocked.
 *
 * Files end in .e2e.ts, not .spec.ts: Jest runs every .spec.ts of src-ui as a unit test.
 */
export default defineConfig({
  testDir: '.',
  testMatch: '*.e2e.ts',
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  // Under src-ui's own ignored folders (src-ui/.gitignore), next to upstream's.
  outputDir: '../test-results/openpaperless',
  reporter: [
    ['list'],
    [
      'html',
      { open: 'never', outputFolder: '../playwright-report/openpaperless' },
    ],
  ],
  use: {
    baseURL: process.env.E2E_PAPERLESS_URL ?? 'http://localhost:8000',
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
