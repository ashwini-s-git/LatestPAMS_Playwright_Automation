// tests/auth/auth.setup.ts
// Runs once before the main test projects. Logs in and saves storageState so
// individual tests can skip the login flow entirely.
import { test as setup } from '@playwright/test';
import path from 'path';
import { getCredentials } from '../../support/env-guard';
import LoginPage from '../../pages/auth/login.page';

export const AUTH_FILE = path.join(__dirname, '../../playwright/.auth/user.json');

setup('authenticate @setup', async ({ page }) => {
  const { username, password } = getCredentials();
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(username, password);
  // Wait until the browser leaves /login (redirect confirms success)
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15_000 });
  await page.context().storageState({ path: AUTH_FILE });
});
