import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend with the session from the `setup` project.
 *
 * Redeploy acts on an application that has already been built and deployed, so
 * every scenario here needs real build infrastructure to have produced a
 * healthy release first — and the negative cases additionally need that build
 * to fail, or the VCS token behind it to be revoked, on demand. None of that
 * can be arranged from the portal, so the redeploy cases are parked as
 * `test.fixme` with the precondition they need. What does run for real is the
 * check that a project with no applications offers no redeploy action.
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

test.describe('14.1 - Positive Redeploy', () => {

  test.beforeEach(async ({ page, project }) => {
    test.setTimeout(120000);
    await openApplications(page, project);
  });

  test('14.1.0 – No Redeploy Action Without an Application', async ({ page }) => {
    await expect(page.getByTestId('deployment-action-redeploy')).toHaveCount(0);
  });

  // Needs an application that has already completed a successful build and
  // deployment in this environment.
  test.fixme('14.1.1 – Re-deploy Application Successfully', async ({ page }) => {
    const firstRow = page.getByTestId('ag-grid-table').locator('.ag-row').first();
    await expect(firstRow).toBeVisible({ timeout: 15000 });

    await firstRow.getByTestId('deployment-action-dropdown-btn').first().click();

    const redeployOption = page.getByTestId('deployment-action-redeploy').first();
    await expect(redeployOption).toBeVisible();
    await redeployOption.click();

    const modal = page.getByTestId('deploy-confirmation-modal').first();
    await expect(modal).toBeVisible();
    await expect(modal.getByTestId('deploy-confirmation-message').first())
      .toContainText(/are you sure you want to redeploy this application/i);

    const confirmBtn = modal.getByTestId('deploy-confirmation-confirm-btn');
    await expect(confirmBtn).toBeEnabled();
    await confirmBtn.click();

    await expect(page.locator('.toast-message')).toContainText(/re-?deployed successfully/i, { timeout: 30000 });
  });

});

test.describe('14.2 - Negative Redeploy', () => {

  test.beforeEach(async ({ page, project }) => {
    test.setTimeout(120000);
    await openApplications(page, project);
  });

  // Needs an existing application whose next build fails for real — the build
  // outcome is decided by the pipeline, not by anything the portal sends.
  test.fixme('14.2.1 – Re-deploy Fails Due to Build Error', async ({ page }) => {
    const firstRow = page.getByTestId('ag-grid-table').locator('.ag-row').first();
    await expect(firstRow).toBeVisible({ timeout: 15000 });

    await firstRow.getByTestId('deployment-action-dropdown-btn').first().click();
    await page.getByTestId('deployment-action-redeploy').first().click();

    const modal = page.getByTestId('deploy-confirmation-modal').first();
    await expect(modal).toBeVisible();
    await modal.getByTestId('deploy-confirmation-confirm-btn').click();

    await expect(page.locator('.toast-message')).toContainText(/failed/i, { timeout: 30000 });
  });

  // Needs an application caught mid-build, which requires a real build running
  // long enough for the grid to report it as "Building".
  test.fixme('14.2.2 – Re-deploy When Deployment Is In Progress', async ({ page }) => {
    const firstRow = page.getByTestId('ag-grid-table').locator('.ag-row').first();
    await expect(firstRow).toBeVisible({ timeout: 15000 });

    await firstRow.getByTestId('deployment-action-dropdown-btn').first().click();

    const redeployOption = page.getByTestId('deployment-action-redeploy').first();
    await expect(redeployOption).toHaveAttribute('aria-disabled', 'true');
  });

  // Needs a VCS-sourced application whose repository access is revoked between
  // the original deploy and the redeploy.
  test.fixme('14.2.3 – Re-deploy Fails Due to Repository Access Issue', async ({ page }) => {
    const firstRow = page.getByTestId('ag-grid-table').locator('.ag-row').first();
    await expect(firstRow).toBeVisible({ timeout: 15000 });

    await firstRow.getByTestId('deployment-action-dropdown-btn').first().click();
    await page.getByTestId('deployment-action-redeploy').first().click();

    const modal = page.getByTestId('deploy-confirmation-modal').first();
    await expect(modal).toBeVisible();
    await modal.getByTestId('deploy-confirmation-confirm-btn').click();

    await expect(page.locator('.toast-message')).toContainText(/unable to fetch repository/i, { timeout: 30000 });
  });

});
