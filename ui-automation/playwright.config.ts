import { defineConfig, devices } from '@playwright/test';
import { baseURL, STORAGE_STATE } from './env';

/**
 * Everything the UI automation suite needs lives in this directory: the specs,
 * the fixtures, the credentials file, the saved session and the run output.
 * Paths below are relative to this config, so the suite stays self-contained
 * and nothing it produces lands at the repo root.
 */
export default defineConfig({
  testDir: '.',

  // Traces, screenshots and videos from failed runs.
  outputDir: '.artifacts/results',

  timeout: 60 * 1000,
  expect: { timeout: 10 * 1000 },

  /**
   * The suite drives a real backend with one shared account and the specs
   * create, rename and delete the same projects and environments. Running them
   * in parallel would have them fight over that state, so this stays serial on
   * purpose — not an oversight.
   */
  fullyParallel: false,
  workers: 1,

  retries: process.env.CI ? 2 : 0,
  forbidOnly: !!process.env.CI,

  reporter: process.env.CI
    ? [
        ['list'],
        ['junit', { outputFile: '.artifacts/junit.xml' }],
        ['html', { outputFolder: '.artifacts/report', open: 'never' }],
      ]
    : [['list'], ['html', { outputFolder: '.artifacts/report', open: 'never' }]],

  use: {
    baseURL,
    viewport: { width: 1280, height: 800 },
    ignoreHTTPSErrors: true,

    // Against a live environment a failure is often not reproducible, so keep
    // enough evidence to diagnose it from the first run.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts$/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: STORAGE_STATE },
      dependencies: ['setup'],
      testIgnore: /auth\.setup\.ts$/,
    },
  ],
});
