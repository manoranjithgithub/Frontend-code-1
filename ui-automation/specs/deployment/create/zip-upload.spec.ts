import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend with the session from the `setup` project.
 *
 * This is the only case that carries the ZIP wizard past the final Submit, so
 * it creates a real deployment and a real build. The suite has no deployment
 * teardown, and the wizard up to Submit is already covered for real by
 * create-basic-details.spec.ts, so the case is parked as `test.fixme` rather
 * than left to accumulate deployments in the shared account.
 */

test.describe('Create New Deployment - ZIP Upload (Vue.js App)', () => {

  test.slow();

  const ZIP_FILE_URL = 'https://nimbuz-users-artifacts.s3.ap-southeast-1.amazonaws.com/UI-Automation/vuejs-app-final.zip';

  async function openCreateApplication(page: Page, project: CreatedProject) {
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

    const newAppBtn = page.getByTestId('btn-new-application');
    await expect(newAppBtn).toBeVisible({ timeout: 60000 });
    await newAppBtn.click();

    await page.waitForURL(/.*\/create-application.*/, { timeout: 60000 });
    await expect(page.getByTestId('select-type')).toBeVisible();
  }

  // Needs a deployment teardown path: submitting here creates a real
  // deployment and build in the environment that nothing in the suite removes.
  test.fixme('Create Deployment with Default Prefilled Values', async ({ page, project }) => {
    await openCreateApplication(page, project);

    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-zip').click();

    const response = await page.request.get(ZIP_FILE_URL);
    const buffer = await response.body();

    await page.getByTestId('input-zip-file').setInputFiles({
      name: 'vuejs-app-final.zip',
      mimeType: 'application/zip',
      buffer: buffer
    });

    // The archive is uploaded and inspected server-side before the form appears.
    const submitFileBtn = page.getByTestId('btn-zip-submit');
    await expect(submitFileBtn).toBeEnabled({ timeout: 60000 });
    await submitFileBtn.click();

    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toBeVisible({ timeout: 30000 });
    await nameInput.fill(`ui-automation-vue-${Date.now()}`);

    await page.locator('input[formcontrolname="port"]').fill('8080');
    await expect(page.locator('select[formcontrolname="instanceType"]')).not.toHaveValue('');

    await page.getByTestId('btn-next').click();
    await page.getByTestId('btn-next').click();
    await page.getByTestId('btn-next').click();
    await page.getByTestId('btn-next').click();

    const submitBtn = page.getByTestId('btn-next');
    await expect(submitBtn).toHaveText(/Submit/i);
    await submitBtn.click();

    // Submitting hands the archive to the build pipeline before the app routes
    // back to the grid.
    await page.waitForURL(/.*\/applications$/, { timeout: 60000 });
    await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });
  });

});
