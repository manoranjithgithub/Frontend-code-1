import { test, expect, Page } from '../../../fixtures';
import { ProjectEnvContext, deleteDeploymentApi, listDeployments } from '../../../helpers/api';
import * as path from 'node:path';

/**
 * Basic Details Spec (Quality Bible 3.1.1 – 3.1.12 & Negative Validations)
 *
 * Uses real APIs and real frontend navigation with Project and Environment reuse.
 * Employs local test package: Sample-app.zip
 */
test.describe('Create Deployment - Basic Details Module', () => {
  test.slow();

  const ZIP_FILE_PATH = path.resolve(__dirname, '../../../test-data/Sample-app.zip');

  async function openCreateApplication(page: Page, projectContext: ProjectEnvContext) {
    const { project, environment } = projectContext;

    await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });

    const projectCard = page.getByTestId('project-card').filter({ hasText: project.name });
    await expect(projectCard).toBeVisible({ timeout: 60000 });
    await projectCard.click();

    const envCard = page.getByTestId('environment-card').filter({ hasText: environment.name }).first();
    await expect(envCard).toBeVisible({ timeout: 60000 });
    await envCard.click();

    const proceedBtn = page.getByTestId('proceed-btn');
    await expect(proceedBtn).toBeEnabled({ timeout: 60000 });
    await proceedBtn.click();

    await page.waitForURL(/.*\/applications$/, { timeout: 60000 });

    const newAppBtn = page.getByTestId('btn-new-application');
    await expect(newAppBtn).toBeVisible({ timeout: 60000 });
    await newAppBtn.click();

    await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
    await expect(page.getByTestId('select-type')).toBeVisible({ timeout: 60000 });
  }

  async function uploadZipDirect(page: Page) {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-zip').click();

    const fileInput = page.getByTestId('input-zip-file');
    await fileInput.setInputFiles(ZIP_FILE_PATH);

    const submitFileBtn = page.getByTestId('btn-zip-submit');
    await expect(submitFileBtn).toBeEnabled({ timeout: 60000 });
    await submitFileBtn.click();

    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toHaveValue(/.+/, { timeout: 15000 });
  }

  async function completeWizardAndSubmit(page: Page) {
    // 1. Basic Details -> Environment Variables
    await page.getByTestId('btn-next').click();
    await expect(page.locator('.step.active .label')).toContainText('Environment variable', { timeout: 30000 });

    // 2. Environment Variables -> Secrets
    await page.getByTestId('btn-next').click();
    await expect(page.locator('.step.active .label')).toContainText('Secrets', { timeout: 30000 });

    // 3. Secrets -> Config as File
    await page.getByTestId('btn-next').click();
    await expect(page.locator('.step.active .label')).toContainText('Config as file', { timeout: 30000 });

    // 4. Config as File -> Review
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 30000 });

    // 5. Review -> Submit Application
    await expect(page.getByTestId('btn-next')).toBeEnabled({ timeout: 30000 });
    await page.getByTestId('btn-next').click();

    // Submit Application: verify navigation to /applications
    await expect(page).toHaveURL(/.*\/applications$/, { timeout: 60000 });
  }





  async function viewAndVerifyApplicationDetails(page: Page, appName: string) {
    await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

    const appRow = page.locator('.ag-row').filter({ hasText: appName });
    await expect(appRow).toBeVisible({ timeout: 60000 });

    // View Application: click application name
    await appRow.locator('.ag-cell[col-id="name"]').click();

    // Verify Application Details / Deployment Status
    await expect(page).toHaveURL(/.*\/applications\/application-details.*/, { timeout: 60000 });
    await expect(page.locator('body')).toContainText(appName, { timeout: 30000 });
  }

  async function deleteApplication(api: APIRequestContext, projectContext: ProjectEnvContext, page: Page, appName: string) {
    try {
      const actionsButton = page.locator('button.action-dropdown-toggle').first();
      await actionsButton.waitFor({ state: 'visible', timeout: 10000 }).catch(() => null);

      if (await actionsButton.isVisible()) {
        await actionsButton.click();
        const deleteAction = page.locator('a.dropdown-item.delete-action').first();
        const isBuildingDisabled = (await deleteAction.getAttribute('class'))?.includes('building-disabled') ||
                                    (await deleteAction.getAttribute('aria-disabled')) === 'true';

        if (await deleteAction.isVisible() && !isBuildingDisabled) {
          await deleteAction.click();
          const modal = page.locator('app-confirmation-modal');
          await expect(modal).toBeVisible({ timeout: 15000 });
          await modal.locator('input').first().fill(appName);
          const confirmButton = modal.getByTestId('confirmation-confirm-btn');
          if (await confirmButton.isEnabled()) {
            await confirmButton.click();
            await expect(page).toHaveURL(/.*\/applications$/, { timeout: 30000 });
            return;
          }
        }
      }
    } catch {
      // Fallback to API deletion
    }

    await deleteDeploymentByName(api, projectContext, appName);
  }

  async function deleteDeploymentByName(api: APIRequestContext, projectContext: ProjectEnvContext, name: string) {
    try {
      const envId = projectContext.environment.id;
      const projId = projectContext.project.id;
      const deployments = await listDeployments(api, envId);
      const match = deployments.find((d: { id: string; name: string }) => d.name === name);
      if (match?.id) {
        await deleteDeploymentApi(api, match.id, projId, envId);
      }
    } catch (error) {
      console.warn(`[cleanup] could not delete deployment "${name}":`, error);
    }
  }

  test.beforeEach(async ({ page, projectContext }) => {
    await openCreateApplication(page, projectContext);
  });

  test.afterEach(async ({ api, projectContext }) => {
    try {
      const deployments = await listDeployments(api, projectContext.environment.id);
      for (const dep of deployments) {
        await deleteDeploymentApi(
          api,
          dep.id,
          projectContext.project.id,
          projectContext.environment.id
        );
      }
    } catch {
      // Best-effort cleanup
    }
  });

  test.describe('Happy Flow Scenarios (QB 3.1.1 - 3.1.12)', () => {
    /**
     * Combined Flow 1: Core Form Field Validation & Full End-to-End Submission Lifecycle (QB 3.1.1, 3.1.2, 3.1.3, 3.1.4)
     */
    test('3.1.1, 3.1.2, 3.1.3, 3.1.4 - Full End-to-End Basic Details & Deployment Lifecycle', async ({ page, api, projectContext }) => {
      await page.getByTestId('select-type').click();
      await page.getByTestId('option-type-zip').click();

      const fileInput = page.getByTestId('input-zip-file');
      await fileInput.setInputFiles(ZIP_FILE_PATH);

      const submitFileBtn = page.getByTestId('btn-zip-submit');
      await expect(submitFileBtn).toBeEnabled({ timeout: 60000 });
      await submitFileBtn.click();

      const nameInput = page.locator('input[formcontrolname="name"]');
      await expect(nameInput).toHaveValue(/.+/);
      await expect(page.locator('input[formcontrolname="replicas"]')).toHaveValue('1');
      await expect(page.locator('select[formcontrolname="instanceType"]')).toBeVisible();

      const appName = `user-service-${Date.now().toString(36)}`;
      await nameInput.clear();
      await nameInput.fill(appName);

      const replicasInput = page.locator('input[formcontrolname="replicas"]');
      await replicasInput.clear();
      await replicasInput.fill('3');

      const instanceTypeSelect = page.locator('select[formcontrolname="instanceType"]');
      await instanceTypeSelect.selectOption({ index: 1 });

      await page.locator('input[formcontrolname="port"]').fill('3000');

      // Complete Wizard Steps -> Submit Application
      await completeWizardAndSubmit(page);

      // View Application & Verify Details / Deployment Status
      await viewAndVerifyApplicationDetails(page, appName);

      // Delete Application (UI or API fallback if building)
      await deleteApplication(api, projectContext, page, appName);
    });


    /**
     * Combined Flow 2: Optional Fields, Monorepo & Custom Dockerfile Configurations (QB 3.1.5, 3.1.8, 3.1.9, 3.1.10, 3.1.11, 3.1.12)
     */
    test('3.1.5, 3.1.8, 3.1.9, 3.1.10, 3.1.11, 3.1.12 - Optional Fields, Monorepo & Dockerfile Paths', async ({ page }) => {
      await uploadZipDirect(page);

      const appName = `opt-monorepo-${Date.now().toString(36)}`;
      await page.locator('input[formcontrolname="name"]').fill(appName);
      await page.locator('input[formcontrolname="port"]').fill('8080');

      await page.locator('input[formcontrolname="healthEndpoint"]').fill('/health');
      await page.locator('input[formcontrolname="folderPath"]').fill('users-service');
      await page.locator('input[formcontrolname="dockerFileName"]').fill('Dockerfile.dev');

      await page.getByTestId('btn-next').click();

      await expect(
        page.getByTestId('step-label-environment-variable')
      ).toBeVisible({ timeout: 30000 });
    });

    /**
     * Combined Flow 3: Auto Scaling Management (QB 3.1.6, 3.1.7)
     */
    test('3.1.6, 3.1.7 - Auto Scaling Toggle Enable & Disable Validation', async ({ page }) => {
      await uploadZipDirect(page);

      await page.locator('input[formcontrolname="name"]').fill(`hpa-app-${Date.now().toString(36)}`);
      await page.locator('input[formcontrolname="port"]').fill('8080');

      const autoScaleSlider = page.locator('input[formcontrolname="hpaEnabled"] ~ span.slider');

      await autoScaleSlider.click();
      await expect(page.getByTestId('input-hpa-min')).toBeVisible();
      await expect(page.getByTestId('input-hpa-max')).toBeVisible();

      await page.getByTestId('input-hpa-min').fill('2');
      await page.getByTestId('input-hpa-max').fill('5');

      await autoScaleSlider.click();
      await expect(page.getByTestId('input-hpa-min')).not.toBeVisible();
      await expect(page.getByTestId('input-hpa-max')).not.toBeVisible();

      const replicasInput = page.locator('input[formcontrolname="replicas"]');
      await expect(replicasInput).toBeVisible();
      await expect(replicasInput).toHaveValue('1');

      await autoScaleSlider.click();
      await page.getByTestId('input-hpa-min').fill('2');
      await page.getByTestId('input-hpa-max').fill('5');

      await page.getByTestId('btn-next').click();

      await expect(
        page.getByTestId('step-label-environment-variable')
      ).toBeVisible({ timeout: 30000 });
    });
  });

  test.describe('Negative Validations', () => {
    test('3.2.1 - Empty Application Name', async ({ page }) => {
      await uploadZipDirect(page);

      const nameInput = page.locator('input[formcontrolname="name"]');
      await nameInput.click();
      await nameInput.evaluate((element: HTMLInputElement) => {
        element.value = '';
        element.dispatchEvent(new InputEvent('input', { bubbles: true, data: '' }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        element.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
      });

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('step-label-general')).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('error-name-required')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.2 - Invalid Application Name Format', async ({ page }) => {
      await uploadZipDirect(page);

      const nameInput = page.locator('input[formcontrolname="name"]');
      await nameInput.clear();
      await nameInput.fill('My_App!');
      await nameInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-name-pattern'))
        .toContainText(/letters, numbers, or hyphens/i, { timeout: 15000 });
      await expect(page.getByTestId('step-label-general')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.3 - Application Name Exceeds Maximum Length', async ({ page }) => {
      await uploadZipDirect(page);

      const nameInput = page.locator('input[formcontrolname="name"]');
      await nameInput.clear();
      await nameInput.fill('this-application-name-exceeds-forty-characters');
      await nameInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-name-maxlength'))
        .toContainText(/maximum 40 characters allowed/i, { timeout: 15000 });
      await expect(page.getByTestId('step-label-general')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.4 - Replicas Set to Zero', async ({ page }) => {
      await uploadZipDirect(page);

      const replicasInput = page.locator('input[formcontrolname="replicas"]');
      await replicasInput.clear();
      await replicasInput.fill('0');
      await replicasInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-replicas-min')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.5 - Negative Replicas Value', async ({ page }) => {
      await uploadZipDirect(page);

      const replicasInput = page.locator('input[formcontrolname="replicas"]');
      await replicasInput.clear();
      await replicasInput.fill('-1');
      await replicasInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-replicas-min')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.6 - Non-numeric Replicas Value', async ({ page }) => {
      await uploadZipDirect(page);

      const replicasInput = page.locator('input[formcontrolname="replicas"]');
      await replicasInput.clear();
      await replicasInput.fill('abc');
      await replicasInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-replicas-pattern')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.7 - Invalid Port Number', async ({ page }) => {
      await uploadZipDirect(page);

      const portInput = page.locator('input[formcontrolname="port"]');
      await portInput.fill('0');
      await portInput.blur();

      await page.getByTestId('btn-next').click();
      await expect(page.getByTestId('error-port-range')).toBeVisible({ timeout: 15000 });

      await portInput.clear();
      await portInput.fill('70000');
      await portInput.blur();

      await expect(page.getByTestId('error-port-range')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.12 - Auto Scaling Enabled Without Min/Max Values', async ({ page }) => {
      await uploadZipDirect(page);

      const autoScaleSlider = page.locator('input[formcontrolname="hpaEnabled"] ~ span.slider');
      await autoScaleSlider.click();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-hpamin-required')).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('error-hpamax-required')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.13 - Min Replicas Less Than 1', async ({ page }) => {
      await uploadZipDirect(page);

      const autoScaleSlider = page.locator('input[formcontrolname="hpaEnabled"] ~ span.slider');
      await autoScaleSlider.click();

      const minReplicasInput = page.getByTestId('input-hpa-min');
      await minReplicasInput.fill('0');
      await minReplicasInput.blur();

      await page.getByTestId('btn-next').click();
      await expect(page.getByTestId('error-hpamin-min')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.14 - Max Replicas Less Than Min Replicas', async ({ page }) => {
      await uploadZipDirect(page);

      const autoScaleSlider = page.locator('input[formcontrolname="hpaEnabled"] ~ span.slider');
      await autoScaleSlider.click();

      await page.getByTestId('input-hpa-min').fill('5');
      await page.getByTestId('input-hpa-max').fill('2');

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-hpamax-maxlessthanmin')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.15 - Save & Continue Without Required Fields', async ({ page }) => {
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-type-required')).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('error-name-required')).toBeVisible({ timeout: 15000 });
    });
  });
});
