import { test, expect, Page } from '@playwright/test';

declare const Buffer: any;

async function loginIfRequired(page: Page) {
  if (!page.url().includes('/login')) return;

  const loginBtn = page.getByTestId('login-submit');
  if (await loginBtn.count()) {
    await page.getByTestId('login-username').fill('Testing');
    await page.getByTestId('login-password').fill('Test@123');
    await page.getByTestId('login-submit').click();
    await page.waitForURL('**/projects*', { timeout: 60000 });
    return;
  }

  await page.getByRole('textbox').first().fill('Testing');
  await page.getByRole('textbox').nth(1).fill('Test@123');
  await page.getByRole('button', { name: /login/i }).click();
  await page.waitForURL('**/projects*', { timeout: 60000 });
}

async function gotoCreateApplicationSecretsStep(page: Page) {
  test.setTimeout(180000);

  await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (page.url().includes('/login')) {
    await loginIfRequired(page);
  }

  await page.waitForURL('**/projects*', { timeout: 60000 });
  await page.waitForLoadState('networkidle').catch(() => null);

  const firstProject = page.getByTestId('project-card').first();
  await expect(firstProject).toBeVisible({ timeout: 60000 });
  await firstProject.click();

  const firstEnv = page.getByTestId('environment-card').first();
  await expect(firstEnv).toBeVisible({ timeout: 60000 });
  await firstEnv.click();

  const proceedBtn = page.getByTestId('proceed-btn');
  await expect(proceedBtn).toBeEnabled({ timeout: 60000 });
  await proceedBtn.click();

  await page.waitForURL('**/applications*', { timeout: 60000 });
  await page.waitForLoadState('networkidle').catch(() => null);

  const newAppBtn = page.getByTestId('btn-new-application');
  await expect(newAppBtn).toBeVisible({ timeout: 60000 });
  await newAppBtn.click();

  await page.waitForURL('**/create-application*', { timeout: 60000 });
  await page.waitForLoadState('networkidle').catch(() => null);

  await page.getByTestId('select-type').click();
  await page.getByTestId('option-type-zip').click();

  const zipInput = page.getByTestId('input-zip-file');
  await expect(zipInput).toBeVisible({ timeout: 30000 });
  await zipInput.setInputFiles({
    name: `e2e-app-${Date.now()}.zip`,
    mimeType: 'application/zip',
    buffer: Buffer.from('not-a-real-zip-but-valid-for-extension-check'),
  });

  const zipSubmit = page.getByTestId('btn-zip-submit');
  await expect(zipSubmit).toBeEnabled({ timeout: 30000 });
  await zipSubmit.click();

  const nameInput = page.getByTestId('input-name');
  await expect(nameInput).toBeVisible({ timeout: 60000 });
  await nameInput.fill(`create-secrets-e2e-${Date.now()}`);

  const instanceSelect = page.getByTestId('select-instance-type');
  await expect(instanceSelect).toBeVisible({ timeout: 60000 });
  const firstInstanceLabel = (await instanceSelect.locator('option').first().textContent())?.trim();
  if (!firstInstanceLabel) {
    throw new Error('Instance types not loaded: expected at least one <option> in `select-instance-type`.');
  }
  await instanceSelect.selectOption({ label: firstInstanceLabel });

  await page.getByTestId('btn-next').click();
  await page.getByTestId('btn-next').click();

  await expect(page.getByTestId('btn-secret-new')).toBeVisible({ timeout: 60000 });
}

test.describe('5.1 - Positive Create Secrets', () => {
  test.slow();

  test.beforeEach(async ({ page }) => {
    await gotoCreateApplicationSecretsStep(page);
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
    await expect(page.getByTestId('secrets-list')).toBeVisible({ timeout: 30000 });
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
    await expect(page.getByText('DB_PASSWORD', { exact: true })).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('API_KEY', { exact: true })).toBeVisible();
    await expect(page.getByText('JWT_SECRET', { exact: true })).toBeVisible();
  });

  test('5.1.3 – Add Secrets Using JSON Format', async ({ page }) => {
    await page.getByTestId('btn-secret-raw-editor').click();
    await page.getByTestId('raw-editor-tab-json').click();
    const editor = page.getByTestId('raw-editor-textarea');
    await expect(editor).toBeVisible();
    await editor.fill('{\n  \"DB_PASSWORD\": \"P@ssw0rd123\",\n  \"API_KEY\": \"abc123xyz\",\n  \"JWT_SECRET\": \"securetoken\"\n}');
    await page.getByTestId('raw-editor-update').click();
    await expect(page.getByText('DB_PASSWORD', { exact: true })).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('API_KEY', { exact: true })).toBeVisible();
    await expect(page.getByText('JWT_SECRET', { exact: true })).toBeVisible();
  });

  test('5.1.4 - Auto-Save Secrets on Continue Without Clicking Add Secret to List', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();
    await page.getByTestId('input-secret-name').fill('DB_PASSWORD');
    await page.getByTestId('input-secret-value').fill('P@ssw0rd123');
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('label-file-upload')).toBeVisible({ timeout: 60000 });

  });
});

test.describe('5.2 - Negative Create Secrets', () => {
  test.slow();

  test.beforeEach(async ({ page }) => {
    await gotoCreateApplicationSecretsStep(page);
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
    const urlBefore = page.url();
    await page.getByTestId('btn-next').click();
    // navigation should be blocked; URL must remain on the create-application flow
    await expect(page).toHaveURL(/create-application/, { timeout: 5000 });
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