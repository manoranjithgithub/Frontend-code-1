import { Page } from '@playwright/test';

/**
 * Handles GitHub OAuth authentication and application authorization if redirected to github.com/login.
 * 
 * If the page is redirected to GitHub login within 5 seconds, it fills credentials,
 * submits the form, clicks authorization if requested, and waits for redirect back to application creation.
 */
export async function handleGithubOAuthIfNeeded(
  page: Page,
  options?: { username?: string; password?: string }
): Promise<void> {
  const username = options?.username || process.env.UI_AUTOMATION_GITHUB_USERNAME || 'manoranjithgithub';
  const password = options?.password || process.env.UI_AUTOMATION_GITHUB_PASSWORD || 'Manoranjith.P@123';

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
