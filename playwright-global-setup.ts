import { chromium, FullConfig } from '@playwright/test';
import { envConfig } from './e2e/playwright/env';
import * as fs from 'fs';
import * as path from 'path';

async function globalSetup(config: FullConfig) {
  const baseURL = process.env.BASE_URL || config.projects[0]?.use?.baseURL || `https://app.${envConfig.domain}`;

  const authDir = path.join(process.cwd(), 'playwright', '.auth');
  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true });
  }

  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // 👉 Go to app
    await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 15000 });

    // 👉 Wait for page to stabilize
    await page.waitForLoadState('networkidle');

    // 👉 Wait for login form (if not already logged in)
    const usernameInput = page.getByRole('textbox').first();
    await usernameInput.waitFor({ state: 'visible', timeout: 15000 });

    // 👉 Fill login details
    await usernameInput.fill('Development');
    await page.getByRole('textbox').nth(1).fill('Test@123');

    // 👉 Click login
    await page.getByRole('button', { name: /login/i }).click();

    // 👉 Wait for navigation after login
    await page.waitForURL('**/projects*', { timeout: 30000 });
    await page.waitForLoadState('networkidle');

  } catch (err) {
    console.log(`⚠️ Global setup login/navigation skipped (${baseURL}):`, err instanceof Error ? err.message : err);
  }

  // 👉 Save session
  await context.storageState({ path: path.join(authDir, 'user.json') });

  await browser.close();
}

export default globalSetup;