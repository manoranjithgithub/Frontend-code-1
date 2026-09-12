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
 * The secrets editor is the same component in two places: the create-application
 * wizard and the Secrets tab of an existing application. Everything these tests
 * assert that is client side — required-field rules and raw-editor parsing — is
 * exercised in the wizard, on a project created by the `project` fixture and torn
 * down with it. Nothing is submitted, so nothing extra needs cleaning up.
 *
 * The scenarios that save secrets on an existing application need that
 * application to have a completed build: while a release is building, or after
 * it failed or was cancelled, the component locks the whole fieldset
 * (see checkFormDisabledState in deployment-secrets.component.ts). A deployment
 * created inside a test has no successful build for minutes, and the shared dev
 * account offers no way to force one, so those are parked as `test.fixme`
 * rather than faked with a route mock.
 */

/** Scratch dir for the throwaway archive the wizard needs to get past step one. */
let scratchDir: string;

function makeArchive(name: string): string {
  const filePath = join(scratchDir, `${name}.zip`);
  writeFileSync(filePath, 'dummy zip content placeholder');
  return filePath;
}

/**
 * Walks the create-application wizard as far as the Secrets step. The wizard is
 * used rather than an existing application because it is the only way to reach
 * an unlocked secrets editor without a successfully built deployment.
 */
async function openSecretsStep(page: Page, project: CreatedProject): Promise<void> {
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

  await page.getByTestId('input-zip-file').setInputFiles(makeArchive(uniqueName('secrets-app')));

  const submitFileBtn = page.getByTestId('btn-zip-submit');
  await expect(submitFileBtn).toBeEnabled();
  await submitFileBtn.click();

  const nameInput = page.locator('input[formcontrolname="name"]');
  await expect(nameInput).toBeVisible({ timeout: 60000 });
  await nameInput.fill(uniqueName('secrets-app'));

  const portInput = page.locator('input[formcontrolname="port"]');
  if (await portInput.isVisible()) {
    await portInput.fill('8080');
  }

  // General -> Environment variable -> Secrets
  await page.getByTestId('btn-next').click();
  await page.getByTestId('btn-next').click();

  await expect(page.getByTestId('btn-secret-new')).toBeVisible({ timeout: 30000 });
}

async function openSecretRawEditor(page: Page): Promise<void> {
  await page.getByTestId('btn-secret-raw-editor').click();
  await expect(page.getByTestId('raw-editor-textarea')).toBeVisible({ timeout: 15000 });
}

async function fillRawEditor(page: Page, content: string, format: 'env' | 'json'): Promise<void> {
  await page.getByTestId(format === 'env' ? 'raw-editor-tab-env' : 'raw-editor-tab-json').click();

  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();
  await editor.fill(content);
}

test.describe('10.1 - Edit Secrets by Application Status', () => {

  test.beforeEach(async ({ page, project }) => {
    test.setTimeout(120000);
    scratchDir = mkdtempSync(join(tmpdir(), 'nimbuz-ui-automation-secrets-'));
    await openSecretsStep(page, project);
  });

  test.afterEach(async () => {
    rmSync(scratchDir, { recursive: true, force: true });
  });

  // 10.1.1 – 10.1.15 all save secrets on an existing application and expect the
  // "Secrets updated successfully" toast. That requires an application whose
  // last release succeeded; a build cannot be completed within a test run and
  // the dev backend exposes no way to force a release status.
  test.fixme('10.1.1 – Edit Secret When Application Status is Degraded', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.2 – Edit Secret When Application Status is Running', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.3 – Edit Secret When Application Status is Not Available', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.4 – Add New Secret When Application Status is Degraded', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.5 – Add New Secret When Application Status is Running', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.6 – Add New Secret When Application Status is Not Available', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.7 – Edit Secrets Using Raw Editor (.env Format) When Application Status is Degraded', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.8 – Edit Secrets Using Raw Editor (.env Format) When Application Status is Running', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.9 – Edit Secrets Using Raw Editor (.env Format) When Application Status is Not Available', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.10 – Edit Secrets Using JSON Format When Application Status is Degraded', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.11 – Edit Secrets Using JSON Format When Application Status is Running', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.12 – Edit Secrets Using JSON Format When Application Status is Not Available', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.13 – Edit Secrets When Application Is Stopped', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.14 – Edit Secrets When Application Is Stopped and Last Release Status is Cancelled', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  test.fixme('10.1.15 – Edit Secrets When Application Is Stopped and Last Release Status is Failed', async ({ page }) => {
    await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible();
  });

  /**
   * The remaining scenarios are client-side rules in the secrets editor, so they
   * are the same component and the same code path wherever it is mounted. The
   * application status in each title only ever decided which row the old suite
   * clicked; it has no bearing on the rule being asserted.
   */
  test.describe('10.2 - Negative Edit Secrets', () => {

    // Needs an application with a release actively building, which cannot be
    // held in that state for the length of a test.
    test.fixme('10.2.1 – Edit Secrets While Application Is Building', async ({ page }) => {
      await expect(page.getByText(/secrets cannot be edited while the application is building/i)).toBeVisible();
    });

    for (const status of ['Degraded', 'Running', 'Not Available'] as const) {
      const index = { 'Degraded': 2, 'Running': 3, 'Not Available': 4 }[status];

      test(`10.2.${index} – Submit Secret with Empty Name When Application Status is ${status}`, async ({ page }) => {
        await page.getByTestId('btn-secret-new').click();
        await page.getByTestId('input-secret-name').fill('');
        await page.getByTestId('input-secret-value').fill('Password@123');
        await page.getByTestId('btn-secret-add-to-list').click();

        await expect(page.getByText(/secret key is required/i)).toBeVisible();
        await expect(page.getByTestId('secrets-list')).toHaveCount(0);
      });
    }

    for (const status of ['Degraded', 'Running', 'Not Available'] as const) {
      const index = { 'Degraded': 5, 'Running': 6, 'Not Available': 7 }[status];

      test(`10.2.${index} – Submit Secret with Empty Value When Application Status is ${status}`, async ({ page }) => {
        await page.getByTestId('btn-secret-new').click();
        await page.getByTestId('input-secret-name').fill('DB_PASSWORD');
        await page.getByTestId('input-secret-value').fill('');
        await page.getByTestId('btn-secret-add-to-list').click();

        await expect(page.getByText(/secret value is required/i)).toBeVisible();
        await expect(page.getByTestId('secrets-list')).toHaveCount(0);
      });
    }

    for (const status of ['Degraded', 'Running', 'Not Available'] as const) {
      const index = { 'Degraded': 8, 'Running': 9, 'Not Available': 10 }[status];

      test(`10.2.${index} – Invalid Raw Editor Format for Secrets When Application Status is ${status}`, async ({ page }) => {
        await openSecretRawEditor(page);
        await fillRawEditor(page, 'DB_PASSWORD secret123\nJWT_SECRET:token', 'env');

        await expect(page.getByText(/invalid secret format/i)).toBeVisible();
        // The editor refuses to apply content it could not parse.
        await expect(page.getByTestId('raw-editor-update')).toBeDisabled();
      });
    }

    for (const status of ['Degraded', 'Running', 'Not Available'] as const) {
      const index = { 'Degraded': 11, 'Running': 12, 'Not Available': 13 }[status];

      test(`10.2.${index} – Invalid JSON Format for Secrets When Application Status is ${status}`, async ({ page }) => {
        await openSecretRawEditor(page);
        await fillRawEditor(page, '{\n  "DB_PASSWORD": "secret123",\n  "JWT_SECRET":\n}', 'json');

        await expect(page.getByText(/invalid secret json format/i)).toBeVisible();
        await expect(page.getByTestId('raw-editor-update')).toBeDisabled();
      });
    }

    // "No changes detected." only fires from the Secrets tab's Save changes
    // button, which needs an existing, unlocked application.
    test.fixme('10.2.14 – Submit Without Any Changes When Application Status is Degraded', async ({ page }) => {
      await expect(page.getByText(/no changes detected/i)).toBeVisible();
    });

    test.fixme('10.2.15 – Submit Without Any Changes When Application Status is Running', async ({ page }) => {
      await expect(page.getByText(/no changes detected/i)).toBeVisible();
    });

    test.fixme('10.2.16 – Submit Without Any Changes When Application Status is Not Available', async ({ page }) => {
      await expect(page.getByText(/no changes detected/i)).toBeVisible();
    });

  });

});
