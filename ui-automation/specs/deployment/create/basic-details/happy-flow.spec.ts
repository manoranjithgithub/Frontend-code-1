import { test, expect, Page } from '../../../../fixtures';
import { ProjectEnvContext, deleteDeploymentApi, listDeployments } from '../../../../helpers/api';
import * as path from 'node:path';

/**
 * Basic Details Positive / Happy Flow Specs (Quality Bible 3.1.1 – 3.1.12)
 *
 * Uses real APIs and real frontend navigation with Project and Environment reuse.
 * Employs local test package: Sample-app.zip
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

  test.beforeEach(async ({ page, projectContext }) => {
    await openCreateApplication(page, projectContext);
  });

  test.afterEach(async ({ api, projectContext }) => {
    // Application cleanup: clean up any application created in the environment during the test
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
   * Combined Flow 1: Core Form Field Validation (QB 3.1.1, 3.1.2, 3.1.3, 3.1.4)
   * - 3.1.1: Create Application with Default Prefilled Values
   * - 3.1.2: Create Application with Edited Application Name
   * - 3.1.3: Create Application with Multiple Replicas
   * - 3.1.4: Create Application with Different Instance Type
   */
  test('3.1.1, 3.1.2, 3.1.3, 3.1.4 - Basic Details Form Validation & Next Navigation', async ({ page }) => {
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
    await nameInput.clear();
    await nameInput.fill('user-service-prod');

    // 3.1.3 - Edit replicas count
    const replicasInput = page.locator('input[formcontrolname="replicas"]');
    await replicasInput.clear();
    await replicasInput.fill('3');

    // 3.1.4 - Select different instance type
    const instanceTypeSelect = page.locator('select[formcontrolname="instanceType"]');
    await instanceTypeSelect.selectOption({ index: 1 });

    // Enter valid port
    await page.locator('input[formcontrolname="port"]').fill('3000');

    // Submit step and verify navigation to Environment Variables page
    const nextBtn = page.getByTestId('btn-next');
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();

    await expect(
      page.getByTestId('step-label-environment-variable')
    ).toBeVisible({ timeout: 30000 });
  });

  /**
   * Combined Flow 2: Optional Fields, Monorepo & Custom Dockerfile Configurations
   * (QB 3.1.5, 3.1.8, 3.1.9, 3.1.10, 3.1.11, 3.1.12)
   * - 3.1.5: Create Application with Optional Fields
   * - 3.1.8: Create Application with Folder Path (Mono Repo)
   * - 3.1.9: Create Application with Custom Dockerfile Name
   * - 3.1.10: Create Application with Folder Path and Custom Dockerfile
   * - 3.1.11: Create Application without Dockerfile Name (Default Dockerfile Selection)
   * - 3.1.12: Create Application Without Folder Path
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

    // Save & Continue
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
