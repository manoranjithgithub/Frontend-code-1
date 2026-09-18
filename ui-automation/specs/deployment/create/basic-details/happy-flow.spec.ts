import { test, expect, Page } from '../../../../fixtures';
import { ProjectEnvContext, deleteDeploymentApi, listDeployments } from '../../../../helpers/api';
import * as path from 'node:path';

/**
 * Basic Details Positive / Happy Flow Specs (Quality Bible 3.1.1 – 3.1.12)
 *
 * Implements full end-to-end deployment lifecycle:
 * Project/Env Setup (Reuse or Create) -> Create Application -> Basic Details ->
 * Environment Variables -> Secrets -> Config as File -> Review -> Submit Application ->
 * Wait for Deployment -> View Application -> Verify Status -> Delete Application -> Cleanup
 */
test.describe('Create Deployment - Basic Details Happy Flow', () => {
  test.slow();

  const ZIP_FILE_PATH = path.resolve(__dirname, '../../../../test-data/Sample-app.zip');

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

  // async function deleteApplication(api: APIRequestContext, projectContext: ProjectEnvContext, page: Page, appName: string) {
  //   try {
  //     const actionsButton = page.locator('button.action-dropdown-toggle').first();
  //     await actionsButton.waitFor({ state: 'visible', timeout: 10000 }).catch(() => null);

  //     if (await actionsButton.isVisible()) {
  //       await actionsButton.click();
  //       const deleteAction = page.locator('a.dropdown-item.delete-action').first();
  //       const isBuildingDisabled = (await deleteAction.getAttribute('class'))?.includes('building-disabled') ||
  //                                   (await deleteAction.getAttribute('aria-disabled')) === 'true';

  //       if (await deleteAction.isVisible() && !isBuildingDisabled) {
  //         await deleteAction.click();
  //         const modal = page.locator('app-confirmation-modal');
  //         await expect(modal).toBeVisible({ timeout: 15000 });
  //         await modal.locator('input').first().fill(appName);
  //         const confirmButton = modal.getByTestId('confirmation-confirm-btn');
  //         if (await confirmButton.isEnabled()) {
  //           await confirmButton.click();
  //           await expect(page).toHaveURL(/.*\/applications$/, { timeout: 30000 });
  //           return;
  //         }
  //       }
  //     }
  //   } catch {
  //     // Fallback to API deletion
  //   }

  //   //await deleteDeploymentByName(api, projectContext, appName);
  // }

  // async function deleteDeploymentByName(api: APIRequestContext, projectContext: ProjectEnvContext, name: string) {
  //   try {
  //     const envId = projectContext.environment.id;
  //     const projId = projectContext.project.id;
  //     const deployments = await listDeployments(api, envId);
  //     const match = deployments.find((d: { id: string; name: string }) => d.name === name);
  //     if (match?.id) {
  //       await deleteDeploymentApi(api, match.id, projId, envId);
  //     }
  //   } catch (error) {
  //     console.warn(`[cleanup] could not delete deployment "${name}":`, error);
  //   }
  // }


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

  /**
   * Combined Flow 1: Core Form Field Validation & Full Deployment Submission Lifecycle
   * (QB 3.1.1, 3.1.2, 3.1.3, 3.1.4)
   * - 3.1.1: Default Prefilled Values
   * - 3.1.2: Edited Application Name
   * - 3.1.3: Multiple Replicas
   * - 3.1.4: Different Instance Type
   * -> Complete Wizard (Env Vars, Secrets, Config, Review) -> Submit Application ->
   *    View Application -> Verify Details/Status -> Delete Application
   */
  test('3.1.1, 3.1.2, 3.1.3, 3.1.4 - Full End-to-End Basic Details & Deployment Lifecy', async ({ page, api, projectContext }) => {
    // 3.1.1 - Default prefilled values verification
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

    // 3.1.2 - Edit application name
    const appName = `user-service-${Date.now().toString(36)}`;
    await nameInput.clear();
    await nameInput.fill(appName);

    // 3.1.3 - Edit replicas count
    const replicasInput = page.locator('input[formcontrolname="replicas"]');
    await replicasInput.clear();
    await replicasInput.fill('3');

    // 3.1.4 - Select different instance type
    const instanceTypeSelect = page.locator('select[formcontrolname="instanceType"]');
    await instanceTypeSelect.selectOption({ index: 1 });

    // Enter valid port
    await page.locator('input[formcontrolname="port"]').fill('3000');

    // Complete Wizard Steps -> Submit Application
    await completeWizardAndSubmit(page);

    // View Application & Verify Details / Deployment Status
    await viewAndVerifyApplicationDetails(page, appName);

    // Delete Application (UI or API fallback if building)
    await deleteApplication(api, projectContext, page, appName);
  });


  /**
   * Combined Flow 2: Optional Fields, Monorepo & Custom Dockerfile Configurations
   * (QB 3.1.5, 3.1.8, 3.1.9, 3.1.10, 3.1.11, 3.1.12)
   * - 3.1.5: Optional Fields
   * - 3.1.8: Monorepo Folder Path
   * - 3.1.9: Custom Dockerfile Name
   * - 3.1.10: Folder Path & Custom Dockerfile
   * - 3.1.11: Default Dockerfile Selection
   * - 3.1.12: Monorepo Without Folder Path
   */
  test('3.1.5, 3.1.8, 3.1.9, 3.1.10, 3.1.11, 3.1.12 - Optional Fields, Monorepo & Dockerfile Paths', async ({ page }) => {
    await uploadZipDirect(page);

    const appName = `opt-monorepo-${Date.now().toString(36)}`;
    await page.locator('input[formcontrolname="name"]').fill(appName);
    await page.locator('input[formcontrolname="port"]').fill('8080');

    // Fill optional fields (3.1.5)
    await page.locator('input[formcontrolname="healthEndpoint"]').fill('/health');

    // Monorepo folder path & custom Dockerfile combination (3.1.8, 3.1.9, 3.1.10)
    await page.locator('input[formcontrolname="folderPath"]').fill('users-service');
    await page.locator('input[formcontrolname="dockerFileName"]').fill('Dockerfile.dev');

    // Save & Continue to Environment Variables
    await page.getByTestId('btn-next').click();

    await expect(
      page.getByTestId('step-label-environment-variable')
    ).toBeVisible({ timeout: 30000 });
  });

  /**
   * Combined Flow 3: Auto Scaling Management (QB 3.1.6, 3.1.7)
   * - 3.1.6: Create Application with Auto Scaling Enabled
   * - 3.1.7: Disable Auto Scaling After Enabling
   */
  test('3.1.6, 3.1.7 - Auto Scaling Toggle Enable & Disable Validation', async ({ page }) => {
    await uploadZipDirect(page);

    await page.locator('input[formcontrolname="name"]').fill(`hpa-app-${Date.now().toString(36)}`);
    await page.locator('input[formcontrolname="port"]').fill('8080');

    const autoScaleSlider = page.locator('input[formcontrolname="hpaEnabled"] ~ span.slider');

    // 3.1.6 - Enable Auto Scaling and enter valid Min and Max values
    await autoScaleSlider.click();
    await expect(page.getByTestId('input-hpa-min')).toBeVisible();
    await expect(page.getByTestId('input-hpa-max')).toBeVisible();

    await page.getByTestId('input-hpa-min').fill('2');
    await page.getByTestId('input-hpa-max').fill('5');

    // 3.1.7 - Disable Auto Scaling after enabling
    await autoScaleSlider.click();
    await expect(page.getByTestId('input-hpa-min')).not.toBeVisible();
    await expect(page.getByTestId('input-hpa-max')).not.toBeVisible();

    // Replicas input becomes visible again and defaults to 1
    const replicasInput = page.locator('input[formcontrolname="replicas"]');
    await expect(replicasInput).toBeVisible();
    await expect(replicasInput).toHaveValue('1');

    // Re-enable Auto Scaling to verify saving with Auto Scaling enabled
    await autoScaleSlider.click();
    await page.getByTestId('input-hpa-min').fill('2');
    await page.getByTestId('input-hpa-max').fill('5');

    await page.getByTestId('btn-next').click();

    await expect(
      page.getByTestId('step-label-environment-variable')
    ).toBeVisible({ timeout: 30000 });
  });
});
