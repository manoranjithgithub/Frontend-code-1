import { test, expect, Page } from '../../../../fixtures';
import { ProjectEnvContext } from '../../../../helpers/api';
import * as path from 'node:path';

/**
 * Basic Details Negative Validations Specs
 *
 * Validates form errors and field constraints without advancing the wizard.
 * Employs local test package: Sample-app.zip
 */
test.describe('Create Deployment - Basic Details Negative Validations', () => {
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
