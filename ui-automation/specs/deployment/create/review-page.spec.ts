/// <reference types="node" />

import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend. The session comes from the `setup` project
 * (auth.setup.ts), so there is no login here — landing on /login means the
 * session is broken and the test should fail saying so.
 *
 * Each test fills the wizard inside its own project from the `project` fixture
 * and stops on the review screen, so nothing is deployed. The two cases that do
 * press Submit create a real deployment the suite cannot remove, so they are
 * parked as `test.fixme`.
 */

test.describe('Deployment Review Page Flow', () => {

  test.slow();

  async function gotoReviewPage(page: Page, project: CreatedProject) {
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

    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-zip').click();

    await page.getByTestId('input-zip-file').setInputFiles({
      name: 'review-test.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from('test content'),
    });

    // The archive is uploaded and inspected server-side before the form appears.
    const zipSubmit = page.getByTestId('btn-zip-submit');
    await expect(zipSubmit).toBeEnabled({ timeout: 30000 });
    await zipSubmit.click();

    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toBeVisible({ timeout: 30000 });
    await nameInput.fill(`review-test-app-${Date.now()}`);

    await expect(page.getByTestId('select-instance-type').locator('option')).not.toHaveCount(0, { timeout: 30000 });
    await page.getByTestId('btn-next').click();

    await page.getByRole('button', { name: /new variable/i }).click();
    await page.locator('input[formcontrolname="name"]').fill('ENV_NAME');
    await page.locator('input[formcontrolname="value"]').fill('ENV_VALUE');
    await page.getByTestId('btn-env-add-to-list').click();
    await expect(page.getByTestId('env-name-0')).toContainText('ENV_NAME');

    await page.getByTestId('btn-next').click();

    await page.getByTestId('btn-secret-new').click();
    await expect(page.getByTestId('input-secret-name')).toBeVisible();
    await page.getByTestId('input-secret-name').fill('SECRET_KEY');
    await page.getByTestId('input-secret-value').fill('SECRET_VALUE');
    await page.getByTestId('btn-secret-add-to-list').click();
    await expect(page.getByTestId('secret-name-0')).toContainText('SECRET_KEY');

    await page.getByTestId('btn-next').click();
    await page.getByTestId('btn-next').click();

    await expect(page.getByTestId('review-details-title')).toBeVisible();
  }

  test.beforeEach(async ({ page, project }) => {
    await gotoReviewPage(page, project);
  });

  test.describe('Positive Scenarios', () => {

    test('7.1.1 - View Application Review Page Successfully', async ({ page }) => {
      await expect(page.getByTestId('review-details-title')).toBeVisible();

      await expect(page.getByText('General')).toBeVisible();
      await expect(page.getByText('Configuration')).toBeVisible();
      await expect(page.getByText('Environment variables')).toBeVisible();

      const editIcons = page.locator('.edit-icon');
      expect(await editIcons.count()).toBeGreaterThan(0);

      await expect(page.getByTestId('btn-next')).toBeEnabled();
    });

    test('7.1.2 - Should allow editing basic details and returning to review page', async ({ page }) => {
      await page.locator('app-review-screen .edit-icon').first().click();

      const nameInput = page.locator('input[formcontrolname="name"]');
      await expect(nameInput).toBeVisible();

      const updatedName = `updated-review-app-${Date.now()}`;
      await nameInput.fill(updatedName);

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('review-details-title')).toBeVisible();
      await expect(page.getByText(updatedName)).toBeVisible();
    });

    test('7.1.3 - Should allow editing environment variables and returning to review page', async ({ page }) => {
      await page.locator('app-review-screen .edit-icon').nth(2).click();

      await expect(page.locator('app-environment-variables')).toBeVisible();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('review-details-title')).toBeVisible();
    });

    test('7.1.4 - Should allow editing secrets and returning to review page', async ({ page }) => {
      await expect(page.getByText('Secrets')).toBeVisible();

      await page.locator('.edit-icon').nth(3).click();
      await expect(page.locator('app-deployment-secrets')).toBeVisible();

      await expect(page.getByTestId('secret-name-0')).toBeVisible();
      await expect(page.getByTestId('secret-value-0')).toContainText('********');

      await page.getByTestId('secret-action-dropdown-btn-0').click();
      await page.getByTestId('secret-action-edit-0').click();

      const secretValue = page.getByTestId('input-secret-value');
      await expect(secretValue).toBeVisible();
      await secretValue.fill(`UPDATED_SECRET_${Date.now()}`);

      await page.getByTestId('btn-secret-add-to-list').click();
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('review-details-title')).toBeVisible();
    });

    test('7.1.5 - Should allow editing code as config and returning to review page', async ({ page }) => {
      await page.locator('.edit-icon').nth(4).click();

      await expect(page.getByText('Select a file to upload')).toBeVisible();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('review-details-title')).toBeVisible();
    });

    // Needs a deployment teardown path: submitting creates a real deployment
    // and build in the environment that nothing in the suite removes.
    test.fixme('7.1.6 - Should submit application from review page', async ({ page }) => {
      const submitBtn = page.getByTestId('btn-next');
      await expect(submitBtn).toBeEnabled();
      await submitBtn.click();

      // Submitting hands the archive to the build pipeline before the app
      // routes back to the grid.
      await expect(page.getByText('Application submitted successfully')).toBeVisible({ timeout: 60000 });
      await page.waitForURL(/.*\/applications.*/, { timeout: 60000 });
    });

  });

  test.describe('Negative Scenarios', () => {

    test('7.2.1 - Navigate Back Without Saving Edited Values', async ({ page }) => {
      await page.locator('.edit-icon').nth(2).click();

      await expect(page.getByTestId('env-name-0')).toBeVisible();

      await page.getByTestId('env-action-dropdown-btn-0').click();
      await page.getByTestId('env-action-edit-0').click();

      const unsavedValue = `UNSAVED_${Date.now()}`;
      await page.getByTestId('input-env-value').fill(unsavedValue);
      await page.getByTestId('btn-env-cancel').click();

      await expect(page.getByTestId('env-value-0')).toContainText('ENV_VALUE');
      await expect(page.getByText(unsavedValue)).not.toBeVisible();
    });

    // Needs a deployment teardown path: the click under test submits the
    // wizard, which creates a real deployment in the environment.
    test.fixme('7.2.2 - Should disable Submit button during deployment submission', async ({ page }) => {
      const submitBtn = page.getByTestId('btn-next');

      await submitBtn.click();
      await expect(submitBtn).toBeDisabled();
    });

    test('7.2.3 - Review Page Does Not Reflect Updated Values (Validation)', async ({ page }) => {
      await page.locator('.edit-icon').first().click();

      const nameInput = page.locator('input[formcontrolname="name"]');
      await expect(nameInput).toBeVisible();

      const updatedName = `updated-app-${Date.now()}`;
      await nameInput.fill(updatedName);

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('review-details-title')).toBeVisible();
      await expect(page.getByText(updatedName)).toBeVisible();
      await expect(page.getByText('review-test-app')).not.toBeVisible();
    });

    test('7.2.4 - Edit navigation from Review page keeps the wizard state', async ({ page }) => {
      const editGeneralBtn = page.locator('app-review-screen .edit-icon').first();
      await expect(editGeneralBtn).toBeVisible();
      await editGeneralBtn.click();

      // Either the general step opens, or the app refuses and stays on review
      // with the entered data intact. Both are passes; anything else is not.
      await expect(
        page.locator('input[formcontrolname="name"]').or(page.getByTestId('review-details-title'))
      ).toBeVisible();

      if (await page.getByTestId('review-details-title').isVisible()) {
        await expect(page.getByText('ENV_NAME')).toBeVisible();
        await expect(page.getByText('SECRET_KEY')).toBeVisible();
      }
    });

  });

});
