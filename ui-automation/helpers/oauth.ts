import { Page } from '@playwright/test';
import { githubCredentials } from '../env';

/**
 * Handles GitHub OAuth authentication and application authorization if redirected to github.com/login.
 * 
 * Credentials are retrieved from environment variables (UI_AUTOMATION_GITHUB_USERNAME / UI_AUTOMATION_GITHUB_PASSWORD)
 * defined in .env.ui-automation or CI secrets, with zero hardcoded plain-text secrets in source code.
 */
export async function handleGithubOAuthIfNeeded(
  page: Page,
  options?: { username?: string; password?: string }
): Promise<void> {
  const username = options?.username ?? githubCredentials.username;
  const password = options?.password ?? githubCredentials.password;

  try {
    await page.waitForURL(/github\.com\/login/, { timeout: 5000 });
  } catch {
    return;
  }

  if (page.url().includes('github.com/login')) {
    const usernameInput = page.locator('input[name="login"], #login_field');
    if (await usernameInput.isVisible()) {
      await usernameInput.fill(username);
      await page.locator('input[name="password"], #password').fill(password);
      await page.locator('input[type="submit"][name="commit"]').click();
    }

    try {
      const authorizeBtn = page.locator(
        'button[name="authorize"], #js-oauth-authorize-btn, button:has-text("Authorize")'
      ).first();
      if (await authorizeBtn.isVisible({ timeout: 10000 })) {
        await authorizeBtn.click();
      }
    } catch {
      // Ignore if authorize button not present
    }

    await page.waitForURL(/.*\/create-application/, { timeout: 60000 });
  }
}
