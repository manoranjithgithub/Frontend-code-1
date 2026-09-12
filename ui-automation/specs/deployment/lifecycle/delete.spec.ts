import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend with the session from the `setup` project.
 *
 * Deleting a deployment needs an application that has already been created and
 * built in the environment, which cannot be arranged from the portal within a
 * test, so that case is parked as `test.fixme`. What runs for real is that a
 * freshly created environment lists no applications to delete.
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

test.describe('Deployment Deletion Flow', () => {

  test.beforeEach(async ({ page, project }) => {
    await openApplications(page, project);
  });

  test('Should list no deployments to delete in a new environment', async ({ page }) => {
    await expect(page.locator('.ag-row')).toHaveCount(0);
  });

  // Needs an existing application in this environment; creating one requires a
  // real build, so nothing here can seed the row the delete flow acts on.
  test.fixme('Should delete a deployment from the Settings page', async ({ page }) => {
    const firstRow = page.locator('.ag-row').first();
    await expect(firstRow).toBeVisible();

    await firstRow.locator('.ag-cell[col-id="name"]').click();
    await expect(page).toHaveURL(/application-details/);

    await page.getByText('Settings', { exact: true }).first().click();

    const deleteBtn = page.getByTestId('delete-deployment-btn');
    await expect(deleteBtn).toBeVisible();
    await deleteBtn.click();

    const confirmBtn = page.getByTestId('confirmation-confirm-btn');
    await expect(confirmBtn).toBeEnabled();
    await confirmBtn.click();

    await expect(page).toHaveURL(/\/applications$/);
  });

});
