import { test, expect, Page } from '@playwright/test';
import * as path from 'path';

declare const Buffer: any;

function configFixturePath(fileName: string) {
  return path.resolve(__dirname, '..', 'tests', fileName);
}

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

async function gotoCreateApplicationCodeAsConfigStep(page: Page) {
  test.setTimeout(180000);

  await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 120000 });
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
  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('input-config-file')).toBeVisible({ timeout: 60000 });
}

test.describe('6.1 - Positive Create Config', () => {
  test.slow();

  test.beforeEach(async ({ page }) => {
    await gotoCreateApplicationCodeAsConfigStep(page);
  });

  test('6.1.1 – Upload Code as Config Using Supported File Format', async ({ page }) => {
    await expect(page.getByTestId('input-config-file')).toBeVisible();

    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from('app:\n  name: myapp\n  port: 3000\n')
    });

    await expect(page.locator('.file-name')).toHaveText('config.yaml');

    await page.getByTestId('input-config-file-path').fill('/app/config/config.yml');

    const nextBtn = page.getByTestId('btn-next');
    await expect(nextBtn).toBeEnabled({ timeout: 60000 });
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 60000 });
  });

  test('6.1.2 – Set Valid File Path for Code as Config', async ({ page }) => {
    await expect(page.getByTestId('input-config-file')).toBeVisible({ timeout: 60000 });

    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from('app:\n  name: myapp\n  port: 3000\n')
    });

    await expect(page.locator('.file-name')).toHaveText('config.yaml');

    const filePathInput = page.getByTestId('input-config-file-path');
    await expect(filePathInput).toBeVisible();
    await filePathInput.fill('/app/config/application.yml');
    await filePathInput.press('Tab');

    await expect(page.getByTestId('error-file-path-required')).not.toBeVisible();
    await expect(page.getByTestId('error-invalid-file-path')).not.toBeVisible();

    const nextBtn = page.getByTestId('btn-next');
    await expect(nextBtn).toBeEnabled({ timeout: 60000 });
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 60000 });
  });

  test('6.1.3 – Upload Code as Config Using JSON Format', async ({ page }) => {
    await expect(page.getByTestId('input-config-file')).toBeVisible({ timeout: 60000 });

    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{\n  "appName": "myapp",\n  "port": 3000\n}')
    });

    await expect(page.locator('.file-name')).toHaveText('config.json');

    const filePathInput = page.getByTestId('input-config-file-path');
    await filePathInput.fill('/app/config/config.json');
    await filePathInput.press('Tab');

    await expect(page.getByTestId('error-file-path-required')).not.toBeVisible();
    await expect(page.getByTestId('error-invalid-file-path')).not.toBeVisible();

    const nextBtn = page.getByTestId('btn-next');
    await expect(nextBtn).toBeEnabled({ timeout: 60000 });
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 60000 });
  });
});

test.describe('6.2 - Negative Create Config', () => {
  test.slow();

  test.beforeEach(async ({ page }) => {
    await gotoCreateApplicationCodeAsConfigStep(page);
  });

  test('6.2.1 – Upload Unsupported File Type', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');
    await expect(fileInput).toBeVisible({ timeout: 60000 });

    await fileInput.setInputFiles({
      name: 'config.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('some text content')
    });
    await expect(page.getByTestId('error-invalid-file-type')).toHaveText('Only .yml, .yaml, or .json files are supported.');

    await fileInput.setInputFiles({
      name: 'config.xml',
      mimeType: 'application/xml',
      buffer: Buffer.from('<config></config>')
    });
    await expect(page.getByTestId('error-invalid-file-type')).toHaveText('Only .yml, .yaml, or .json files are supported.');

    await fileInput.setInputFiles({
      name: 'config.js',
      mimeType: 'application/javascript',
      buffer: Buffer.from('console.log("config")')
    });
    await expect(page.getByTestId('error-invalid-file-type')).toHaveText('Only .yml, .yaml, or .json files are supported.');

    const nextBtn = page.getByTestId('btn-next');
    await nextBtn.click();
    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.2 – Invalid YML File Content', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');
    await expect(fileInput).toBeVisible({ timeout: 60000 });

    const invalidYml = 'app:\n  name: myapp\n    port: 3000';
    await fileInput.setInputFiles({
      name: 'config.yml',
      mimeType: 'text/yaml',
      buffer: Buffer.from(invalidYml)
    });

    await expect(page.getByTestId('error-invalid-yaml')).toHaveText('Invalid YAML format.');

    await page.getByTestId('input-config-file-path').fill('/app/config/config.yaml');

    const nextBtn = page.getByTestId('btn-next');
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.3 – Invalid YAML File Content', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');
    await expect(fileInput).toBeVisible({ timeout: 60000 });

    const invalidYaml = 'app:\n  name: myapp\n    port: 3000';
    await fileInput.setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from(invalidYaml)
    });

    await expect(page.getByTestId('error-invalid-yaml')).toHaveText('Invalid YAML format.');
    await page.getByTestId('input-config-file-path').fill('/app/config/config.yaml');

    const nextBtn = page.getByTestId('btn-next');
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.4 – Invalid JSON File Content', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');
    await expect(fileInput).toBeVisible({ timeout: 60000 });

    const invalidJson = '{\n  "appName": "myapp",\n  "port": 3000,\n';
    await fileInput.setInputFiles({
      name: 'config.json',
      mimeType: 'application/json',
      buffer: Buffer.from(invalidJson)
    });

    await expect(page.getByTestId('error-invalid-json')).toHaveText('Invalid JSON format.');

    await page.getByTestId('input-config-file-path').fill('/app/config/config.json');

    const nextBtn = page.getByTestId('btn-next');
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.5 – File Path Empty', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');
    await expect(fileInput).toBeVisible({ timeout: 60000 });

    await fileInput.setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from('app: myapp')
    });

    const filePathInput = page.getByTestId('input-config-file-path');
    await filePathInput.click();
    await filePathInput.blur();

    await expect(page.getByTestId('error-file-path-required')).toHaveText('File path is required.');

    const nextBtn = page.getByTestId('btn-next');
    await nextBtn.click();
    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.6 – Invalid File Path Format', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');
    await expect(fileInput).toBeVisible({ timeout: 60000 });

    await fileInput.setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from('app: myapp')
    });

    const filePathInput = page.getByTestId('input-config-file-path');

    await filePathInput.fill('../config.yml');
    await filePathInput.blur();
    await expect(page.getByTestId('error-invalid-file-path')).toHaveText('Invalid file path.');
    await filePathInput.fill('C:\\config.yml');
    await filePathInput.blur();
    await expect(page.getByTestId('error-invalid-file-path')).toHaveText('Invalid file path.');

    await filePathInput.fill('//config.yml');
    await filePathInput.blur();
    await expect(page.getByTestId('error-invalid-file-path')).toHaveText('Invalid file path.');

    const nextBtn = page.getByTestId('btn-next');
    await nextBtn.click();
    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.7 – Navigation Blocked When Validation Fails', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');
    await expect(fileInput).toBeVisible({ timeout: 60000 });
    await fileInput.setInputFiles({
      name: 'config.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{invalid')
    });

    await page.getByTestId('input-config-file-path').fill('/app/config/config.json');

    const nextBtn = page.getByTestId('btn-next');
    await nextBtn.click();

    await expect(page.getByTestId('error-invalid-json')).toHaveText('Invalid JSON format.');
    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.8 – Navigation Blocked with Missing Details', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');
    await expect(fileInput).toBeVisible({ timeout: 60000 });

    await fileInput.setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from('app: myapp')
    });

    const nextBtn = page.getByTestId('btn-next');
    await nextBtn.click();

    await expect(page.getByTestId('error-file-path-required')).toHaveText('File path is required.');
    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.9 – File Size Exceeds Maximum Limit', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');
    await expect(fileInput).toBeVisible({ timeout: 60000 });

    const largeContent = 'a'.repeat(1.1 * 1024 * 1024);
    await fileInput.setInputFiles({
      name: 'large-config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from(largeContent)
    });

    await expect(page.getByTestId('error-file-size-exceeded')).toHaveText('File size exceeds the maximum allowed limit of 1 MB.');
    await expect(page.locator('.file-preview-card')).not.toBeVisible();
  });
});
