/// <reference types="node" />

import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend. The session comes from the `setup` project
 * (auth.setup.ts), so there is no login here — landing on /login means the
 * session is broken and the test should fail saying so.
 *
 * The wizard reads the selected project and environment from the app's own
 * state, so each test walks in through its `project` fixture rather than
 * jumping straight to /applications/create-application. The wizard is never
 * submitted, so no deployment is created.
 */

async function navigateToEnvironmentVariables(page: Page, project: CreatedProject) {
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
    name: 'env-test.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from('test content'),
  });

  // The archive is uploaded and inspected server-side before the form appears.
  const zipSubmit = page.getByTestId('btn-zip-submit');
  await expect(zipSubmit).toBeEnabled({ timeout: 30000 });
  await zipSubmit.click();

  const nameInput = page.locator('input[formcontrolname="name"]');
  await expect(nameInput).toBeVisible({ timeout: 30000 });
  await nameInput.fill(`env-test-app-${Date.now()}`);

  const instanceSelect = page.getByTestId('select-instance-type');
  await expect(instanceSelect.locator('option')).not.toHaveCount(0, { timeout: 30000 });

  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('step-environment-variable')).toHaveClass(/active/);
}

test.describe('4.1 - Positive Create Environment variables', () => {

  test.slow();

  test.beforeEach(async ({ page, project }) => {
    await navigateToEnvironmentVariables(page, project);
  });

  test('4.1.1 - Add Single or Multiple Environment Variables Using Key-Value Fields', async ({ page }) => {
    await page.getByTestId('btn-env-new').click();
    await page.locator('input[formcontrolname="name"]').fill('NODE_ENV');
    await page.locator('input[formcontrolname="value"]').fill('production');
    await page.getByTestId('btn-env-add-row').click();

    await page.locator('input[formcontrolname="name"]').nth(1).fill('API_URL');
    await page.locator('input[formcontrolname="value"]').nth(1).fill('https://api.example.com');

    await page.getByTestId('btn-env-add-to-list').click();

    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'NODE_ENV' })).toBeVisible();
    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'API_URL' })).toBeVisible();

    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('step-secrets')).toHaveClass(/active/);
  });

  test('4.1.2 – Add Environment Variables Using Raw Editor (.env Format)', async ({ page }) => {
    await page.getByTestId('btn-env-raw-editor').click();
    await expect(page.getByTestId('raw-editor-textarea')).toBeVisible();

    const envContent = `NODE_ENV=production\nPORT=3000\nAPI_URL=https://api.example.com`;
    await page.getByTestId('raw-editor-textarea').fill(envContent);

    await page.getByTestId('raw-editor-update').click();

    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'NODE_ENV' })).toBeVisible();
    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'PORT' })).toBeVisible();
    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'API_URL' })).toBeVisible();

    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('step-secrets')).toHaveClass(/active/);
  });

  test('4.1.3 – Add Environment Variables Using JSON Format', async ({ page }) => {
    await page.getByTestId('btn-env-raw-editor').click();
    await expect(page.getByTestId('raw-editor-textarea')).toBeVisible();

    await page.getByTestId('raw-editor-tab-json').click();

    const jsonContent = `{
            "NODE_ENV": "production",
            "PORT": "3000",
            "API_URL": "https://api.example.com"
        }`;

    await page.getByTestId('raw-editor-textarea').fill(jsonContent);

    await page.getByTestId('raw-editor-update').click();

    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'NODE_ENV' })).toBeVisible();
    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'PORT' })).toBeVisible();
    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'API_URL' })).toBeVisible();

    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('step-secrets')).toHaveClass(/active/);
  });

  test('4.1.6 – Auto-Save Environment Variable on Continue Without Clicking Add Env to List', async ({ page }) => {
    await page.getByTestId('btn-env-new').click();
    await page.locator('input[formcontrolname="name"]').fill('AUTO_SAVE_VAR');
    await page.locator('input[formcontrolname="value"]').fill('saved');

    await page.getByTestId('btn-next').click();

    await expect(page.getByTestId('step-secrets')).toHaveClass(/active/);

    await page.getByTestId('btn-previous').click();

    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'AUTO_SAVE_VAR' })).toBeVisible();
    await expect(page.getByTestId(/env-value-\d+/).filter({ hasText: 'saved' })).toBeVisible();
  });

});

/**
 * Client-side validation only — the wizard never advances, so nothing reaches
 * the backend from these.
 */
test.describe('4.2 - Negative Create Environment variables', () => {

  test.slow();

  test.beforeEach(async ({ page, project }) => {
    await navigateToEnvironmentVariables(page, project);
  });

  test('4.2.1 – Variable Name Empty', async ({ page }) => {
    await page.getByTestId('btn-env-new').click();
    await page.locator('input[formcontrolname="value"]').fill('production');
    await page.getByTestId('btn-env-add-to-list').click();

    await expect(page.getByText('Variable name is required.')).toBeVisible();

    await expect(page.getByTestId(/env-value-\d+/)).toHaveCount(0);
  });

  test('4.2.2 – Variable Value Empty', async ({ page }) => {
    await page.getByTestId('btn-env-new').click();
    await page.locator('input[formcontrolname="name"]').fill('NODE_ENV');
    await page.getByTestId('btn-env-add-to-list').click();

    await expect(page.getByText('Variable value is required.')).toBeVisible();

    await expect(page.getByTestId(/env-name-\d+/)).toHaveCount(0);
  });

  test('4.2.3 – Variable Name and Value Both Empty', async ({ page }) => {
    await page.getByTestId('btn-env-new').click();
    await page.getByTestId('btn-env-add-to-list').click();

    await expect(page.getByText('Variable name is required.')).toBeVisible();
    await expect(page.getByText('Variable value is required.')).toBeVisible();
  });

  test('4.2.4 – Duplicate Variable Name', async ({ page }) => {
    await page.getByTestId('btn-env-new').click();

    await page.locator('input[formcontrolname="name"]').fill('NODE_ENV');
    await page.locator('input[formcontrolname="value"]').fill('production');
    await page.getByTestId('btn-env-add-to-list').click();

    await page.getByTestId('btn-env-new').click();
    await page.locator('input[formcontrolname="name"]').fill('NODE_ENV');
    await page.locator('input[formcontrolname="value"]').fill('development');

    await expect(page.getByText('Variable name already exists.')).toBeVisible();

    await page.getByTestId('btn-env-add-to-list').click({ force: true });

    await expect(page.getByTestId(/env-name-\d+/).filter({ hasText: 'NODE_ENV' })).toHaveCount(1);
  });

  test('4.2.5 - Invalid Characters in Variable Name', async ({ page }) => {
    await page.getByTestId('btn-env-new').click();
    await page.locator('input[formcontrolname="name"]').fill('VAR NAME!');
    await page.locator('input[formcontrolname="value"]').fill('production');
    await page.getByTestId('btn-env-add-to-list').click();

    await expect(page.getByText('Only letters (A-Z, a-z, 0-9) and special characters (-, _, .) are allowed.')).toBeVisible();
  });

  test('4.2.6 - Partial Entry in Multiple Rows', async ({ page }) => {
    await page.getByTestId('btn-env-new').click();
    await page.locator('input[formcontrolname="name"]').fill('VAR1');
    await page.locator('input[formcontrolname="value"]').fill('value1');

    await page.getByTestId('btn-env-add-row').click();
    await page.locator('input[formcontrolname="name"]').nth(1).fill('VAR2');

    await page.getByTestId('btn-env-add-to-list').click();

    await expect(page.getByText('Variable value is required.')).toBeVisible();

    await expect(page.getByTestId(/env-name-\d+/)).toHaveCount(0);
  });

  test('4.2.7 – Invalid Raw Editor Format (.env)', async ({ page }) => {
    await page.getByTestId('btn-env-raw-editor').click();

    const invalidEnv = 'NODE_ENV production\nPORT:3000';
    await page.getByTestId('raw-editor-textarea').fill(invalidEnv);

    await expect(page.getByText('Invalid environment variable format')).toBeVisible();
    await expect(page.getByTestId('raw-editor-update')).toBeDisabled();
  });

  test('4.2.8 – Invalid JSON Format', async ({ page }) => {
    await page.getByTestId('btn-env-raw-editor').click();
    await page.getByTestId('raw-editor-tab-json').click();

    const invalidJson = '{\n  "NODE_ENV": "production",\n  "PORT": 3000,\n';
    await page.getByTestId('raw-editor-textarea').fill(invalidJson);

    await expect(page.getByText('Invalid environment variable JSON format')).toBeVisible();
    await expect(page.getByTestId('raw-editor-update')).toBeDisabled();
  });

  test('4.2.9 – Proceed Without Saving Any Environment Variables', async ({ page }) => {
    await expect(page.getByTestId(/env-name-\d+/)).toHaveCount(0);

    await page.getByTestId('btn-next').click();

    await expect(page.getByTestId('step-secrets')).toHaveClass(/active/);
  });

});
