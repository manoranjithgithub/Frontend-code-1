/// <reference types="node" />

import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend. The session comes from the `setup` project
 * (auth.setup.ts), so there is no login here — landing on /login means the
 * session is broken and the test should fail saying so.
 *
 * Each test drives the create-application wizard inside its own project from
 * the `project` fixture, which is deleted afterwards. Nothing below reaches the
 * final submit step, so no deployment is created and there is nothing else to
 * clean up.
 */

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

/** Walks the wizard as far as the code-as-config step, which is what 6.x asserts on. */
async function gotoCodeAsConfigStep(page: Page, project: CreatedProject) {
  await openCreateApplication(page, project);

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
  await nameInput.fill(`ui-automation-cfg-${Date.now()}`);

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
  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('input-config-file')).toBeVisible();
}

test.describe('6.1 - Positive Create Config', () => {
  test.slow();

  test.beforeEach(async ({ page, project }) => {
    await gotoCodeAsConfigStep(page, project);
  });

  test('6.1.1 – Upload Code as Config Using Supported File Format', async ({ page }) => {
    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from('app:\n  name: myapp\n  port: 3000\n')
    });

    await expect(page.locator('.file-name')).toHaveText('config.yaml');

    await page.getByTestId('input-config-file-path').fill('/app/config/config.yml');

    const nextBtn = page.getByTestId('btn-next');
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).toBeVisible();
  });

  test('6.1.2 – Set Valid File Path for Code as Config', async ({ page }) => {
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
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).toBeVisible();
  });

  test('6.1.3 – Upload Code as Config Using JSON Format', async ({ page }) => {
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
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).toBeVisible();
  });
});

/**
 * Client-side validation only — the wizard never advances, so nothing reaches
 * the backend from these.
 */
test.describe('6.2 - Negative Create Config', () => {
  test.slow();

  test.beforeEach(async ({ page, project }) => {
    await gotoCodeAsConfigStep(page, project);
  });

  test('6.2.1 – Upload Unsupported File Type', async ({ page }) => {
    const fileInput = page.getByTestId('input-config-file');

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

    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.2 – Invalid YML File Content', async ({ page }) => {
    const invalidYml = 'app:\n  name: myapp\n    port: 3000';
    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.yml',
      mimeType: 'text/yaml',
      buffer: Buffer.from(invalidYml)
    });

    await expect(page.getByTestId('error-invalid-yaml')).toHaveText('Invalid YAML format.');

    await page.getByTestId('input-config-file-path').fill('/app/config/config.yaml');
    await page.getByTestId('btn-next').click();

    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.3 – Invalid YAML File Content', async ({ page }) => {
    const invalidYaml = 'app:\n  name: myapp\n    port: 3000';
    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from(invalidYaml)
    });

    await expect(page.getByTestId('error-invalid-yaml')).toHaveText('Invalid YAML format.');

    await page.getByTestId('input-config-file-path').fill('/app/config/config.yaml');
    await page.getByTestId('btn-next').click();

    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.4 – Invalid JSON File Content', async ({ page }) => {
    const invalidJson = '{\n  "appName": "myapp",\n  "port": 3000,\n';
    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.json',
      mimeType: 'application/json',
      buffer: Buffer.from(invalidJson)
    });

    await expect(page.getByTestId('error-invalid-json')).toHaveText('Invalid JSON format.');

    await page.getByTestId('input-config-file-path').fill('/app/config/config.json');
    await page.getByTestId('btn-next').click();

    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.5 – File Path Empty', async ({ page }) => {
    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from('app: myapp')
    });

    const filePathInput = page.getByTestId('input-config-file-path');
    await filePathInput.click();
    await filePathInput.blur();

    await expect(page.getByTestId('error-file-path-required')).toHaveText('File path is required.');

    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.7 – Navigation Blocked When Validation Fails', async ({ page }) => {
    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{invalid')
    });

    await page.getByTestId('input-config-file-path').fill('/app/config/config.json');
    await page.getByTestId('btn-next').click();

    await expect(page.getByTestId('error-invalid-json')).toHaveText('Invalid JSON format.');
    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.8 – Navigation Blocked with Missing Details', async ({ page }) => {
    await page.getByTestId('input-config-file').setInputFiles({
      name: 'config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from('app: myapp')
    });

    await page.getByTestId('btn-next').click();

    await expect(page.getByTestId('error-file-path-required')).toHaveText('File path is required.');
    await expect(page.getByTestId('review-details-title')).not.toBeVisible();
  });

  test('6.2.9 – File Size Exceeds Maximum Limit', async ({ page }) => {
    const largeContent = 'a'.repeat(1.1 * 1024 * 1024);
    await page.getByTestId('input-config-file').setInputFiles({
      name: 'large-config.yaml',
      mimeType: 'text/yaml',
      buffer: Buffer.from(largeContent)
    });

    await expect(page.getByTestId('error-file-size-exceeded')).toHaveText('File size exceeds the maximum allowed limit of 1 MB.');
    await expect(page.locator('.file-preview-card')).not.toBeVisible();
  });
});
