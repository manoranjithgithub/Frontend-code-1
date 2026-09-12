import { test as setup, expect } from '@playwright/test';
import { credentials, STORAGE_STATE } from './env';

/**
 * Signs in once per run. Playwright treats this as the `setup` project, so the
 * `chromium` project depends on it and every spec starts from the session it
 * writes to STORAGE_STATE.
 *
 * Logging in for real is deliberate: the app derives userId and accountId from
 * the returned token (auth.service) and loads policies straight after
 * (permission.service), so a genuine session gives the suite the same
 * localStorage the product builds at runtime — no fixture token to expire.
 *
 * This must fail loudly. A setup that swallows a bad login and writes an empty
 * session turns one clear error into dozens of confusing ones downstream.
 */
setup('authenticate', async ({ page }) => {
  await page.goto('/login');

  const username = page.locator('input[formcontrolname="username"]');
  await expect(username).toBeVisible();

  await username.fill(credentials.username);
  await page.locator('input[formcontrolname="password"]').fill(credentials.password);
  await page.getByTestId('btn-login').click();

  // The component only routes to /projects once the token is usable and
  // policies have resolved, so this is the app's own definition of success.
  await page.waitForURL('**/projects**');

  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('accessToken')), {
      message: 'login did not persist an accessToken',
      timeout: 15_000,
    })
    .not.toBeNull();

  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('userId')), {
      message: 'login did not resolve a userId from the token',
      timeout: 15_000,
    })
    .not.toBeNull();

  await page.context().storageState({ path: STORAGE_STATE });
});
