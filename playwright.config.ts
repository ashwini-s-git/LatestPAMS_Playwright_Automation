// playwright.config.ts
import { ENV_NAME } from './support/env'; // must be first: loads ENV-specific config
import { defineConfig, devices } from '@playwright/test';
import { assertSafeTarget } from './support/env-guard';

const baseURL = assertSafeTarget(process.env.BASE_URL);
const runDir = ENV_NAME;
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  outputDir: `test-results/${runDir}/artifacts`,
  metadata: { env: ENV_NAME, baseURL },
  fullyParallel: true, // tests in the same file run sequentially; tests in different files run in parallel
  forbidOnly: isCI,
  retries: isCI ? 1 : 0, // retries expose flakiness; report retried passes as "flaky"
  workers: isCI ? 2 : undefined,
  timeout: 60_000, //60 SEC PER TEST
  expect: { timeout: 10_000 }, //ASSERTION TIMEOUT 10 SEC
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: `playwright-report/${runDir}`, title: `${ENV_NAME.toUpperCase()} Test Report` }],
    ['junit', { outputFile: `test-results/${runDir}/junit.xml` }],
    ['json', { outputFile: `test-results/${runDir}/results.json` }],
    ['./reporters/extent-reporter', { outputFile: `playwright-report/${runDir}/extent-report.html` }],
  ],
  use: {
    baseURL,
    // Headless by default. Set HEADLESS=false explicitly to run a headed browser.
    headless: process.env.HEADLESS ? process.env.HEADLESS !== 'false' : true,
    testIdAttribute: process.env.TEST_ID_ATTRIBUTE ?? 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 20_000,//Click/fill actions timeout 10 SEC
    navigationTimeout: 40_000, //page navigation timeout 30 SEC
  },
  
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    // firefox excluded: firefox.exe fails to launch on this machine (side-by-side error); re-add with: { name: 'firefox', use: { ...devices['Desktop Firefox'] } }
    // webkit intentionally excluded (browser not installed); re-add with: { name: 'webkit', use: { ...devices['Desktop Safari'] } }
  ],
});
