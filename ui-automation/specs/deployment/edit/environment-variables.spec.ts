/// <reference types="node" />

import { test, expect, Page } from '../../../fixtures';
import { CreatedProject, uniqueName } from '../../../helpers/api';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Runs against the real backend. The session comes from the `setup` project
 * (auth.setup.ts), so there is no token seeding and no inline login here.
 *
 * The previous version of this suite invented the application status: it
 * fulfilled the statusengine SSE stream with whatever value the scenario title
 * named, then picked the row that matched. Nothing about that reflected the
 * deployment's real state, and the save it asserted on never reached the API.
 *
 * Application status is decided by the cluster and cannot be steered from a
 * test, so every scenario whose subject is "when the status is X" is parked as
 * `test.fixme`. What remains real is the environment-variable editor itself,
 * exercised in the create-application wizard on a project the `project` fixture
 * creates and removes. Nothing is submitted there, so there is nothing else to
 * clean up.
 */

/** Scratch dir for the throwaway archive the wizard needs to get past step one. */
let scratchDir: string;

function makeArchive(name: string): string {
  const filePath = join(scratchDir, `${name}.zip`);
  writeFileSync(filePath, 'dummy zip content placeholder');
  return filePath;
}

/** Walks the create-application wizard as far as the Environment variable step. */
async function openEnvironmentVariablesStep(page: Page, project: CreatedProject): Promise<void> {
  await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });

  // Pick this test's own project by name — `.first()` would land on whatever
  // the shared account happens to list first.
  const projectCard = page.getByTestId('project-card').filter({ hasText: project.name });
  await expect(projectCard).toBeVisible({ timeout: 60000 });
  await projectCard.click();

  const envCard = page.getByTestId('environment-card').filter({ hasText: project.envName }).first();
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

  await page.getByTestId('select-type').click();
  await page.getByTestId('option-type-zip').click();

  await page.getByTestId('input-zip-file').setInputFiles(makeArchive(uniqueName('env-app')));

  const submitFileBtn = page.getByTestId('btn-zip-submit');
  await expect(submitFileBtn).toBeEnabled();
  await submitFileBtn.click();

  const nameInput = page.locator('input[formcontrolname="name"]');
  await expect(nameInput).toBeVisible({ timeout: 60000 });
  await nameInput.fill(uniqueName('env-app'));

  const portInput = page.locator('input[formcontrolname="port"]');
  if (await portInput.isVisible()) {
    await portInput.fill('8080');
  }

  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('btn-env-new')).toBeVisible({ timeout: 30000 });
}

function variableRow(page: Page, name: string) {
  return page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: name });
}

/** The add form starts collapsed and the "New Variables" button replaces it. */
async function openEnvironmentVariableForm(page: Page): Promise<void> {
  const nameInput = page.getByTestId('input-env-name');

  if (!(await nameInput.isVisible())) {
    await page.getByTestId('btn-env-new').click();
  }

  await expect(nameInput).toBeVisible({ timeout: 15000 });
}

async function addEnvironmentVariable(page: Page, name: string, value: string): Promise<void> {
  await openEnvironmentVariableForm(page);

  await page.getByTestId('input-env-name').fill(name);
  await page.getByTestId('input-env-value').fill(value);
  await page.getByTestId('btn-env-add-to-list').click();

  await expect(variableRow(page, name)).toBeVisible({ timeout: 15000 });
}

async function openEnvironmentVariableRawEditor(page: Page): Promise<void> {
  await page.getByTestId('btn-env-raw-editor').click();
  await expect(page.getByTestId('raw-editor-textarea')).toBeVisible({ timeout: 15000 });
}

async function fillRawEditor(page: Page, content: string, format: 'env' | 'json'): Promise<void> {
  await page.getByTestId(format === 'env' ? 'raw-editor-tab-env' : 'raw-editor-tab-json').click();

  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible({ timeout: 15000 });
  await editor.fill(content);
}

test.describe('9.1 - Edit Environment Variables by Application Status', () => {

  test.beforeEach(async ({ page, project }) => {
    test.setTimeout(120000);
    scratchDir = mkdtempSync(join(tmpdir(), 'nimbuz-ui-automation-env-'));
    await openEnvironmentVariablesStep(page, project);
  });

  test.afterEach(async () => {
    rmSync(scratchDir, { recursive: true, force: true });
  });

  /**
   * 9.1.1 – 9.1.15 save on the Environment Variables tab of an existing
   * application and expect the "Environment variables updated successfully"
   * toast. That needs an application whose last release succeeded — the editor
   * locks itself while a release is building, failed or was cancelled — and it
   * needs the cluster to report the named status. Neither can be arranged from
   * a test against the real dev backend.
   */
  test.fixme('9.1.1 – Edit Environment Variables When Application Status is Degraded', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.2 – Edit Environment Variables When Application Status is Running', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.3 – Edit Environment Variables When Application Status is Not Available', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.4 – Add New Environment Variable When Application Status is Degraded', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.5 – Add New Environment Variable When Application Status is Running', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.6 – Add New Environment Variable When Application Status is Not Available', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.7 – Edit Environment Variables Using Raw Editor When Application Status is Degraded', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.8 – Edit Environment Variables Using Raw Editor When Application Status is Running', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.9 – Edit Environment Variables Using Raw Editor When Application Status is Not Available', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.10 – Edit Environment Variables Using JSON Format When Application Status is Degraded', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.11 – Edit Environment Variables Using JSON Format When Application Status is Running', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.12 – Edit Environment Variables Using JSON Format When Application Status is Not Available', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.13 – Edit Environment Variables When Application Is Stopped and Last Release Status is Success', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.14 – Edit Environment Variables When Application Is Stopped and Last Release Status is Cancelled', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('9.1.15 – Edit Environment Variables When Application Is Stopped and Last Release Status is Failed', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  /**
   * The editor itself is the same component wherever it is mounted, so its
   * client-side behaviour is covered here without a deployment.
   */
  test.describe('9.2 - Environment Variable Editor', () => {

    test('9.2.1 – Add and Edit an Environment Variable', async ({ page }) => {
      const name = uniqueName('LOG_LEVEL').toUpperCase().replace(/-/g, '_');

      await addEnvironmentVariable(page, name, 'debug');

      const row = variableRow(page, name).first();
      await row.locator('button[data-testid^="env-action-dropdown-btn-"]').click();
      await row.locator('[data-testid^="env-action-edit-"]').click();

      await page.getByTestId('input-env-value').fill('info');
      await page.getByTestId('btn-env-add-to-list').click();

      await expect(row).toContainText('info', { timeout: 15000 });
    });

    test('9.2.2 – Variable Name and Value Are Required', async ({ page }) => {
      await openEnvironmentVariableForm(page);

      await page.getByTestId('input-env-name').fill('');
      await page.getByTestId('input-env-value').fill('production');
      await page.getByTestId('btn-env-add-to-list').click();

      await expect(page.getByText(/variable name is required/i)).toBeVisible();
    });

    test('9.2.3 – Raw Editor Applies Valid .env Content', async ({ page }) => {
      await openEnvironmentVariableRawEditor(page);
      await fillRawEditor(page, 'NODE_ENV=production\nPORT=3000\nCACHE_ENABLED=true', 'env');
      await page.getByTestId('raw-editor-update').click();

      await expect(variableRow(page, 'NODE_ENV')).toBeVisible({ timeout: 15000 });
      await expect(variableRow(page, 'CACHE_ENABLED')).toBeVisible({ timeout: 15000 });
    });

    test('9.2.4 – Raw Editor Applies Valid JSON Content', async ({ page }) => {
      await openEnvironmentVariableRawEditor(page);
      await fillRawEditor(page, '{\n  "NODE_ENV": "production",\n  "PORT": "3000"\n}', 'json');
      await page.getByTestId('raw-editor-update').click();

      await expect(variableRow(page, 'NODE_ENV')).toBeVisible({ timeout: 15000 });
      await expect(variableRow(page, 'PORT')).toBeVisible({ timeout: 15000 });
    });

  });

});
