// fixtures/index.ts  (common fixtures shared by every application)
import { test as base, expect } from '@playwright/test';
import { getCredentials } from '../support/env-guard';
import { Logger, logger } from '../support/logger';
import { loadData } from '../support/data-loader';
import LoginPage from '../pages/auth/login.page';

export type Credentials = { username: string; password: string };

type Fixtures = {
  /** Test-user credentials for the active APP/ENV from environment variables only. Never hardcode. */
  credentials: Credentials;
  log: Logger;
  /** Typed JSON loader: data<T>('file.json') reads the active app's test-data folder. */
  data: <T>(file: string) => T;
  autoLogin: void;
};

export const test = base.extend<Fixtures>({
  credentials: async ({}, use) => {
    await use(getCredentials());
  },
  autoLogin: [async ({ page, credentials }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(credentials.username, credentials.password);
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15_000 });
    await use();
  }, { auto: true }],
  log: async ({}, use, testInfo) => {
    await use(logger.child(testInfo.title.slice(0, 30)));
  },
  data: async ({}, use) => {
    await use(<T>(file: string) => loadData<T>(file));
  },
});

export { expect };
