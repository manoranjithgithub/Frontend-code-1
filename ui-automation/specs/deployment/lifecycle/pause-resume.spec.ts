import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend with the session from the `setup` project.
 *
 * Pause and resume act on an application that is already deployed and running,
 * which needs real build infrastructure to have produced a healthy release
 * first. That cannot be arranged from the portal, so those two cases are parked
 * as `test.fixme` with the precondition they need. What does run for real is
 * the check that an environment with no applications offers neither action.
 */

async function openApplications(page: Page, project: CreatedProject) {
  await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });

  // Pick this test's own project by name — `.first()` would land on whatever
  // the shared account lists first.
  const projectCard = page.getByTestId('project-card').filter({ hasText: project.name });
  await expect(projectCard).toBeVisible({ timeout: 60000 });
  await projectCard.click();

  const envCard = page.getByTestId('environment-card').filter({ hasText: project.envName }).first();
  await expect(envCard).toBeVisible({ timeout: 60000 });
  await envCard.click();

  const proceedBtn = page.getByTestId('proceed-btn');
  await expect(proceedBtn).toBeEnabled({ timeout: 60000 });
  await proceedBtn.click();

  await page.waitForURL(/.*\/applications.*/, { timeout: 60000 });
  await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });
}

test.describe('12.1 - Positive Pause/Resume Application', () => {

  test.beforeEach(async ({ page, project }) => {
    await openApplications(page, project);
  });

  test('12.1.0 – No Pause or Resume Action Without an Application', async ({ page }) => {
    await expect(page.getByTestId('deployment-action-pause')).toHaveCount(0);
    await expect(page.getByTestId('deployment-action-resume')).toHaveCount(0);
  });

  // Needs an application that has already completed a successful build and is
  // running in this environment.
  test.fixme('12.1.1 – Pause Application Successfully', async ({ page }) => {
    const firstRow = page.getByTestId('ag-grid-table').locator('.ag-row').first();
    await expect(firstRow).toBeVisible();

    await firstRow.getByTestId('deployment-action-dropdown-btn').first().click();

    const pauseOption = page.getByTestId('deployment-action-pause');
    await expect(pauseOption).toBeVisible();
    await pauseOption.click();

    const modal = page.getByTestId('deploy-confirmation-modal').first();
    await expect(modal).toBeVisible();

    const confirmBtn = modal.getByTestId('deploy-confirmation-confirm-btn');
    await expect(confirmBtn).toBeEnabled();
    await confirmBtn.click();

    await expect(page.locator('.toast-message')).toContainText(/paused successfully/i);
  });

  // Needs an application that is already deployed and currently paused.
  test.fixme('12.1.2 – Resume Application Successfully', async ({ page }) => {
    const firstRow = page.getByTestId('ag-grid-table').locator('.ag-row').first();
    await expect(firstRow).toBeVisible();

    await firstRow.getByTestId('deployment-action-dropdown-btn').first().click();

    const resumeOption = page.getByTestId('deployment-action-resume');
    await expect(resumeOption).toBeVisible();
    await resumeOption.click();

    const modal = page.getByTestId('deploy-confirmation-modal').first();
    await expect(modal).toBeVisible();

    const confirmBtn = modal.getByTestId('deploy-confirmation-confirm-btn');
    await expect(confirmBtn).toBeEnabled();
    await confirmBtn.click();

    await expect(page.locator('.toast-message')).toContainText(/resumed successfully/i);
  });

});
