// playwright.config.ts
import { APP_NAME, ENV_NAME, PROJECT } from './support/env'; // must be first: loads APP/ENV-specific config
import { defineConfig, devices } from '@playwright/test';
import { assertSafeTarget } from './support/env-guard';

const baseURL = assertSafeTarget(process.env.BASE_URL);
const runDir = `${APP_NAME}/${ENV_NAME}`; // separate results and reports per app + environment
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: `./${PROJECT.testDir}`,
  outputDir: `test-results/${runDir}/artifacts`,
  metadata: { project: PROJECT.name, env: ENV_NAME, baseURL },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0, // retries expose flakiness; report retried passes as "flaky"
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: `playwright-report/${runDir}`, title: `${PROJECT.name} ${ENV_NAME.toUpperCase()} Test Report` }],
    ['junit', { outputFile: `test-results/${runDir}/junit.xml` }],
    ['json', { outputFile: `test-results/${runDir}/results.json` }],
  ],
  use: {
    baseURL,
    // Headless by default. Set HEADLESS=false explicitly to run a headed browser.
    headless: process.env.HEADLESS ? process.env.HEADLESS !== 'false' : true,
    testIdAttribute: process.env.TEST_ID_ATTRIBUTE ?? PROJECT.testIdAttribute ?? 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // firefox excluded: firefox.exe fails to launch on this machine (side-by-side error); re-add with: { name: 'firefox', use: { ...devices['Desktop Firefox'] } }
    // webkit intentionally excluded (browser not installed); re-add with: { name: 'webkit', use: { ...devices['Desktop Safari'] } }
  ],
});
