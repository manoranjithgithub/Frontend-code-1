/// <reference types="node" />

import { test, expect, Page, APIRequestContext } from '../../../fixtures';
import {
  CreatedProject,
  createProject,
  deleteProject,
  listEnvironments,
  uniqueName,
} from '../../../helpers/api';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Runs against the real backend with the session from the `setup` project.
 *
 * The positive cases submit the wizard for real: the archive goes to S3 through
 * a presigned URL the backend hands out, and a deployment row is created. Those
 * deployments are removed afterwards through the same endpoint the portal uses
 * (DELETE /deployment/v1/deployments), otherwise the shared account fills up
 * with dead applications run after run.
 *
 * The failure cases that used to force a 4xx/5xx out of S3 or the deployment
 * API cannot be provoked from a client against the real services, so they are
 * parked as `test.fixme` rather than faked.
 */

/** Scratch dir for the archives we hand to the file input, one per test. */
function makeArchive(dir: string, fileName: string, content: string): string {
  const filePath = join(dir, fileName);
  writeFileSync(filePath, content);
  return filePath;
}

/**
 * Deployments are looked up by name because the UI never exposes the id.
 * Teardown is best effort — it must never be the reason a run goes red.
 */
async function deleteDeploymentByName(api: APIRequestContext, project: CreatedProject, name: string) {
  try {
    // createProject does not always echo the environment back, so fall back to
    // asking for the project's environments.
    const environmentId =
      project.environmentId ?? (await listEnvironments(api, project.id))[0]?.id;
    if (!environmentId) return;

    const response = await api.get(`/deployment/v1/deployments?environmentId=${environmentId}`);
    if (!response.ok()) return;

    const body = await response.json();
    const match = (body?.data ?? []).find((d: { id: string; name: string }) => d.name === name);
    if (!match?.id) return;

    await api.delete(
      `/deployment/v1/deployments?deploymentId=${match.id}` +
        `&environmentId=${environmentId}&projectId=${project.id}`
    );
  } catch (error) {
    console.warn(`[cleanup] could not delete deployment "${name}":`, error);
  }
}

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

  await page.waitForURL(/.*\/applications$/, { timeout: 60000 });

  const newAppBtn = page.getByTestId('btn-new-application');
  await expect(newAppBtn).toBeVisible({ timeout: 60000 });
  await newAppBtn.click();

  await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
  await expect(page.getByTestId('select-type')).toBeVisible({ timeout: 60000 });
}

test.describe('Compressed File (ZIP/TAR) Deployment Flow', () => {

  let scratchDir: string;

  test.beforeEach(async ({ page, project }) => {
    test.setTimeout(120000);
    scratchDir = mkdtempSync(join(tmpdir(), 'nimbuz-ui-automation-'));
    await openCreateApplication(page, project);
  });

  test.afterEach(async () => {
    rmSync(scratchDir, { recursive: true, force: true });
  });

  test.describe('Positive Scenarios', () => {

    async function createCompletedDeployment(page: Page, appName: string, format: string) {
      await page.getByTestId('select-type').click();
      await page.getByTestId('option-type-zip').click();

      await page
        .getByTestId('input-zip-file')
        .setInputFiles(makeArchive(scratchDir, `${appName}.${format}`, `dummy ${format} content placeholder`));

      const submitFileBtn = page.getByTestId('btn-zip-submit');
      await expect(submitFileBtn).toBeEnabled();
      await submitFileBtn.click();

      const nameInput = page.locator('input[formcontrolname="name"]');
      await expect(nameInput).toBeVisible({ timeout: 60000 });
      await nameInput.fill(appName);

      const portInput = page.locator('input[formcontrolname="port"]');
      if (await portInput.isVisible()) {
        await portInput.fill('8080');
      }

      await page.getByTestId('btn-next').click();

      // Environment Variables
      const envKey = page.locator('input[formcontrolname="key"]').first();
      await envKey.waitFor({ state: 'visible', timeout: 15000 }).catch(() => null);
      if (await envKey.isVisible()) {
        await envKey.fill('ENV_VAR_1');
        await page.locator('input[formcontrolname="value"]').first().fill('test-value');
      }
      await page.getByTestId('btn-next').click();

      // Secrets
      const newSecretBtn = page.getByTestId('btn-secret-new');
      await newSecretBtn.waitFor({ state: 'visible', timeout: 15000 }).catch(() => null);
      if (await newSecretBtn.isVisible()) {
        await newSecretBtn.click();
        await page.getByTestId('input-secret-name').first().fill('SECRET_1');
        await page.getByTestId('input-secret-value').first().fill('SECRET_VALUE');
        await page.getByTestId('btn-secret-add-to-list').click();
      }
      await page.getByTestId('btn-next').click();

      // Config as file
      await page.getByTestId('btn-next').click();

      // Review
      await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 15000 });
      await page.getByTestId('btn-next').click();

      await expect(page).toHaveURL(/.*\/applications$/, { timeout: 60000 });
    }

    test('2.1.1 - Deployment via ZIP File', async ({ page, api, project }) => {
      const appName = uniqueName('zip-app');

      try {
        await createCompletedDeployment(page, appName, 'zip');
      } finally {
        await deleteDeploymentByName(api, project, appName);
      }
    });

    test('2.1.2 - Deployment via TAR File', async ({ page, api, project }) => {
      const appName = uniqueName('tar-app');

      try {
        await createCompletedDeployment(page, appName, 'tar');
      } finally {
        await deleteDeploymentByName(api, project, appName);
      }
    });

    test('2.1.3 - Multiple Deployments with Same File Name (Same Project)', async ({ page, api, project }) => {
      const appName1 = uniqueName('sameproj1');
      const appName2 = uniqueName('sameproj2');

      try {
        await createCompletedDeployment(page, appName1, 'zip');

        // Same archive file name, same project and environment, second app.
        await openCreateApplication(page, project);
        await createCompletedDeployment(page, appName2, 'zip');
      } finally {
        for (const name of [appName1, appName2]) {
          await deleteDeploymentByName(api, project, name);
        }
      }
    });

    test('2.1.4 - Multiple Deployments with Same File Name (Different Projects)', async ({ page, api, project }) => {
      const appName1 = uniqueName('diffproj1');
      const appName2 = uniqueName('diffproj2');

      // The second project is created here rather than via a fixture because
      // only this test needs one; it is removed in the finally block.
      const otherProject = await createProject(api, { name: uniqueName('ui-automation-zip') });

      try {
        await createCompletedDeployment(page, appName1, 'zip');

        await openCreateApplication(page, otherProject);
        await createCompletedDeployment(page, appName2, 'zip');
      } finally {
        await deleteDeploymentByName(api, project, appName1);
        await deleteDeploymentByName(api, otherProject, appName2);
        await deleteProject(api, otherProject.id);
      }
    });
  });

  test.describe('Negative Scenarios', () => {

    const supportedFormats = ['zip', 'tar'] as const;

    async function openZipUploadModal(page: Page) {
      await page.getByTestId('select-type').click();
      await page.getByTestId('option-type-zip').click();
      await expect(page.getByTestId('input-zip-file')).toBeVisible({ timeout: 15000 });
    }

    /**
     * The 500MB limit is enforced on File.size, so a synthetic File with a
     * faked size exercises the rule without writing half a gigabyte to disk.
     */
    async function setSyntheticFile(page: Page, fileName: string, size: number, content = 'dummy content') {
      await page.evaluate(({ fileName, size, content }) => {
        const input = document.querySelector('input[data-testid="input-zip-file"]') as HTMLInputElement;
        const dt = new DataTransfer();
        const file = new File([content], fileName);
        Object.defineProperty(file, 'size', { value: size });
        dt.items.add(file);
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }, { fileName, size, content });
    }

    test('2.2.1 - Upload Without Selecting ZIP/TAR File', async ({ page }) => {
      await openZipUploadModal(page);
      await page.getByTestId('btn-zip-submit').click();

      await expect(
        page.getByRole('dialog').locator('.text-danger').filter({ hasText: /please choose a valid zip or tar file/i })
      ).toBeVisible();
      await expect(page).toHaveURL(/.*\/create-application$/);
    });

    test('2.2.2 - Close Dialog Box Without Selecting ZIP/TAR File', async ({ page }) => {
      await openZipUploadModal(page);
      await page.locator('.modal .btn-close').click();

      await expect(page.getByTestId('error-zip-file-required'))
        .toContainText(/please choose a valid zip or tar file/i);
      await expect(page).toHaveURL(/.*\/create-application$/);
    });

    test('2.2.3 - Upload Invalid File Format', async ({ page }) => {
      await openZipUploadModal(page);

      await page
        .getByTestId('input-zip-file')
        .setInputFiles(makeArchive(scratchDir, 'invalid-deploy-package.exe', 'invalid package'));

      await expect(
        page.locator('.text-danger').filter({ hasText: /only \.zip and \.tar files are allowed/i })
      ).toBeVisible();
      await expect(page.getByTestId('btn-zip-submit')).toBeDisabled();
    });

    for (const format of supportedFormats) {
      test(`2.2.${format === 'zip' ? '4' : '5'} - Empty ${format.toUpperCase()} File`, async ({ page }) => {
        await openZipUploadModal(page);

        await page
          .getByTestId('input-zip-file')
          .setInputFiles(makeArchive(scratchDir, `empty-package.${format}`, ''));

        await expect(
          page.locator('.text-danger').filter({ hasText: /uploaded file is empty/i })
        ).toBeVisible();
        await expect(page.getByTestId('btn-zip-submit')).toBeDisabled();
      });

      // Needs a genuinely corrupt archive that the real build pipeline rejects.
      // The portal only learns about that asynchronously from the build logs,
      // not from the submit response, so there is no toast to wait on here.
      test.fixme(`2.2.${format === 'zip' ? '7' : '8'} - Corrupted ${format.toUpperCase()} File`, async ({ page }) => {
        await expect(page.getByTestId('review-details-title')).toBeVisible();
      });

      // Needs the real build pipeline to report an invalid application folder
      // structure, which again surfaces in the build logs rather than on submit.
      test.fixme(`2.2.${format === 'zip' ? '10' : '11'} - ${format.toUpperCase()} File with Nested Folders Only`, async ({ page }) => {
        await expect(page.getByTestId('review-details-title')).toBeVisible();
      });

      test(`2.2.${format === 'zip' ? '13' : '14'} - ${format.toUpperCase()} File Size Exceeds Allowed Limit`, async ({ page }) => {
        await openZipUploadModal(page);
        await setSyntheticFile(page, `huge.${format}`, 600 * 1024 * 1024);

        await expect(
          page.locator('.text-danger').filter({ hasText: /file size exceeds the allowed limit of 500mb/i })
        ).toBeVisible();
        await expect(page.getByTestId('btn-zip-submit')).toBeDisabled();
      });

      // Needs the S3 presigned upload to fail. That is a storage-side fault
      // with no client-reachable trigger.
      test.fixme(`2.2.${format === 'zip' ? '16' : '17'} - ${format.toUpperCase()} Upload Fails During Submission`, async ({ page }) => {
        await expect(page.getByTestId('review-details-title')).toBeVisible();
      });
    }
  });
});
