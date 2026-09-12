/// <reference types="node" />

import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend. The session comes from the `setup` project
 * (auth.setup.ts), so there is no login here — landing on /login means the
 * session is broken and the test should fail saying so.
 *
 * Each test walks the create-application wizard inside its own project from the
 * `project` fixture, which is deleted afterwards. The wizard is never submitted,
 * so no deployment is created.
 */

async function gotoSecretsStep(page: Page, project: CreatedProject) {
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

  const zipInput = page.getByTestId('input-zip-file');
  await expect(zipInput).toBeVisible();
  await zipInput.setInputFiles({
    name: `ui-automation-app-${Date.now()}.zip`,
    mimeType: 'application/zip',
    buffer: Buffer.from('not-a-real-zip-but-valid-for-extension-check'),
  });

  // The archive is uploaded and inspected server-side before the form appears.
  const zipSubmit = page.getByTestId('btn-zip-submit');
  await expect(zipSubmit).toBeEnabled({ timeout: 30000 });
  await zipSubmit.click();

  const nameInput = page.getByTestId('input-name');
  await expect(nameInput).toBeVisible({ timeout: 30000 });
  await nameInput.fill(`ui-automation-sec-${Date.now()}`);

  const instanceSelect = page.getByTestId('select-instance-type');
  await expect(instanceSelect).toBeVisible();
  const firstInstanceLabel = (await instanceSelect.locator('option').first().textContent())?.trim();
  if (!firstInstanceLabel) {
    throw new Error('Instance types not loaded: expected at least one <option> in `select-instance-type`.');
  }
  await instanceSelect.selectOption({ label: firstInstanceLabel });

  await page.getByTestId('btn-next').click();
  await page.getByTestId('btn-next').click();

  await expect(page.getByTestId('btn-secret-new')).toBeVisible();
}

test.describe('5.1 - Positive Create Secrets', () => {
  test.slow();

  test.beforeEach(async ({ page, project }) => {
    await gotoSecretsStep(page, project);
  });

  test('5.1.1 – Add Single or Multiple Secrets Using Key–Value Fields', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();
    const nameInputs = page.getByTestId('input-secret-name');
    const valueInputs = page.getByTestId('input-secret-value');
    await expect(nameInputs.first()).toBeVisible();
    await nameInputs.nth(0).fill('DB_PASSWORD');
    await valueInputs.nth(0).fill('P@ssw0rd123');
    await page.getByTestId('btn-secret-add-row-0').click();
    await nameInputs.nth(1).fill('API_KEY');
    await valueInputs.nth(1).fill('abc123xyz');
    await page.getByTestId('btn-secret-add-to-list').click();
    await expect(page.getByTestId('secrets-list')).toBeVisible();
    await expect(page.getByText('DB_PASSWORD', { exact: true })).toBeVisible();
    await expect(page.getByText('API_KEY', { exact: true })).toBeVisible();
  });

  test('5.1.2 – Add Secrets Using Raw Editor (.env Format)', async ({ page }) => {
    await page.getByTestId('btn-secret-raw-editor').click();
    await page.getByTestId('raw-editor-tab-env').click();
    const editor = page.getByTestId('raw-editor-textarea');
    await expect(editor).toBeVisible();
    await editor.fill('DB_PASSWORD=P@ssw0rd123\nAPI_KEY=abc123xyz\nJWT_SECRET=securetoken');
    await page.getByTestId('raw-editor-update').click();
    await expect(page.getByText('DB_PASSWORD', { exact: true })).toBeVisible();
    await expect(page.getByText('API_KEY', { exact: true })).toBeVisible();
    await expect(page.getByText('JWT_SECRET', { exact: true })).toBeVisible();
  });

  test('5.1.3 – Add Secrets Using JSON Format', async ({ page }) => {
    await page.getByTestId('btn-secret-raw-editor').click();
    await page.getByTestId('raw-editor-tab-json').click();
    const editor = page.getByTestId('raw-editor-textarea');
    await expect(editor).toBeVisible();
    await editor.fill('{\n  "DB_PASSWORD": "P@ssw0rd123",\n  "API_KEY": "abc123xyz",\n  "JWT_SECRET": "securetoken"\n}');
    await page.getByTestId('raw-editor-update').click();
    await expect(page.getByText('DB_PASSWORD', { exact: true })).toBeVisible();
    await expect(page.getByText('API_KEY', { exact: true })).toBeVisible();
    await expect(page.getByText('JWT_SECRET', { exact: true })).toBeVisible();
  });

  test('5.1.4 - Auto-Save Secrets on Continue Without Clicking Add Secret to List', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();
    await page.getByTestId('input-secret-name').fill('DB_PASSWORD');
    await page.getByTestId('input-secret-value').fill('P@ssw0rd123');
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('label-file-upload')).toBeVisible();
  });
});

/**
 * Client-side validation only — the wizard never advances, so nothing reaches
 * the backend from these.
 */
test.describe('5.2 - Negative Create Secrets', () => {
  test.slow();

  test.beforeEach(async ({ page, project }) => {
    await gotoSecretsStep(page, project);
  });

  test('5.2.1 – Secret Key Empty', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();
    await page.getByTestId('input-secret-value').fill('P@ssw0rd123');
    await page.getByTestId('btn-secret-add-to-list').click();

    await expect(page.getByText('Secret key is required.')).toBeVisible();
    await expect(page.getByText('DB_PASSWORD', { exact: true })).not.toBeVisible();
  });

  test('5.2.2 – Secret Value Empty', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();
    await page.getByTestId('input-secret-name').fill('DB_PASSWORD');
    await page.getByTestId('btn-secret-add-to-list').click();

    await expect(page.getByText('Secret value is required.')).toBeVisible();
    await expect(page.getByText('DB_PASSWORD', { exact: true })).not.toBeVisible();
  });

  test('5.2.3 – Secret Key and Value Both Empty', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();
    await page.getByTestId('btn-secret-add-to-list').click();

    await expect(page.getByText('Secret key is required.')).toBeVisible();
    await expect(page.getByText('Secret value is required.')).toBeVisible();
  });

  test('5.2.4 – Invalid Characters in Secret Key', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();
    await page.getByTestId('input-secret-name').fill('SECRET@123');
    await page.getByTestId('input-secret-value').fill('P@ssw0rd123');
    await page.getByTestId('btn-secret-add-to-list').click();

    await expect(page.getByText(/Only letters .* and special characters .* are allowed\.?/i)).toBeVisible();
    await expect(page.getByText('SECRET@123', { exact: true })).not.toBeVisible();
  });

  test('5.2.5 – Invalid Raw Editor Format for Secrets', async ({ page }) => {
    await page.getByTestId('btn-secret-raw-editor').click();
    await page.getByTestId('raw-editor-tab-env').click();
    const editor = page.getByTestId('raw-editor-textarea');
    await expect(editor).toBeVisible();
    await editor.fill('DB_PASSWORD P@ssw0rd123\nAPI_KEY:abc123');

    await expect(page.locator('small.text-danger', { hasText: /Invalid.*format/i })).toBeVisible();
    await expect(page.getByTestId('raw-editor-update')).toBeDisabled();
  });

  test('5.2.6 – Invalid JSON Format for Secrets', async ({ page }) => {
    await page.getByTestId('btn-secret-raw-editor').click();
    await page.getByTestId('raw-editor-tab-json').click();
    const editor = page.getByTestId('raw-editor-textarea');
    await expect(editor).toBeVisible();
    await editor.fill('{\n  "DB_PASSWORD": "P@ssw0rd123",\n  "API_KEY": "abc123"\n');

    await expect(page.locator('small.text-danger', { hasText: /Invalid.*JSON/i })).toBeVisible();
    await expect(page.getByTestId('raw-editor-update')).toBeDisabled();
  });

  test('5.2.7 – Navigation blocked When Secret Validation Fails', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();
    await page.getByTestId('input-secret-name').fill('INVALID@KEY');
    await page.getByTestId('input-secret-value').fill('value');
    await page.getByTestId('btn-secret-add-to-list').click();
    await expect(page.getByText(/Only letters .* and special characters .* are allowed\.?/i)).toBeVisible();

    await page.getByTestId('btn-next').click();

    // Navigation should be blocked; the URL must stay on the create-application flow.
    await expect(page).toHaveURL(/create-application/);
    await expect(page.getByTestId('label-file-upload')).not.toBeVisible();
  });

  test('5.2.14 – Partial Entry in Multiple Rows', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();
    const nameInputs = page.getByTestId('input-secret-name');
    const valueInputs = page.getByTestId('input-secret-value');
    await nameInputs.nth(0).fill('DB_PASSWORD');
    await valueInputs.nth(0).fill('P@ssw0rd123');
    await page.getByTestId('btn-secret-add-row-0').click();
    await nameInputs.nth(1).fill('API_KEY');
    await page.getByTestId('btn-secret-add-row-1').click();
    await page.getByTestId('btn-secret-add-to-list').click();
    await expect(page.getByText('Secret key is required.').first()).toBeVisible();
    await expect(page.getByText('Secret value is required.').first()).toBeVisible();
    await expect(page.getByText('DB_PASSWORD', { exact: true })).not.toBeVisible();
  });
});
