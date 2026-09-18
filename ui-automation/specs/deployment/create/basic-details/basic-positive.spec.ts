import { test, expect, Page } from '../../../../fixtures';
import { readSharedProject, CreatedProject } from '../../../../helpers/api';

/**
 * Uses the one shared project/environment project-env.setup.ts resolved for
 * the whole run instead of creating (and deleting) a fresh one per test.
 *
 * The /projects -> select project -> select environment -> Proceed screens
 * exist to write { id, name } for the chosen project/environment into
 * localStorage — that's all the rest of the app reads back out (see
 * deployments.component.ts's getDeployment(env), which only uses env.id).
 * Since the ids are already known from project-env.setup.ts, each test writes
 * them into localStorage itself via addInitScript and goes straight to
 * /applications, skipping that picker UI entirely — including on the very
 * first test.
 *
 * Each test gets its own fresh `page` (the normal per-test fixture), so tests
 * are independent: none of them depends on another having run or passed.
 *
 * Nothing is ever deployed past the Environment Variables step, so there is
 * no cleanup to do.
 */
test.describe('3.1 - Create Application: Basic Details (positive)', () => {

  test.slow();

  const ZIP_FILE_URL = 'https://nimbuz-users-artifacts.s3.ap-southeast-1.amazonaws.com/UI-Automation/vuejs-app-final.zip';

  let sharedProject: CreatedProject;

  test.beforeAll(() => {
    sharedProject = readSharedProject();
  });

  /** Skips the project/environment picker by seeding what it would have written to localStorage. */
  async function selectProjectAndEnvironment(page: Page): Promise<void> {
    await page.addInitScript(
      ({ project, environment }) => {
        localStorage.setItem('project', JSON.stringify(project));
        localStorage.setItem('environment', JSON.stringify(environment));
      },
      {
        project: { id: sharedProject.id, name: sharedProject.name },
        environment: { id: sharedProject.environmentId, name: sharedProject.envName },
      }
    );
  }

  async function openCreateApplication(page: Page): Promise<void> {
    await selectProjectAndEnvironment(page);

    await page.goto('/applications', { waitUntil: 'domcontentloaded', timeout: 60000 });

    const newAppBtn = page.getByTestId('btn-new-application');
    await expect(newAppBtn).toBeVisible({ timeout: 60000 });
    await newAppBtn.click();

    await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
    await expect(page.getByTestId('select-type')).toBeVisible({ timeout: 60000 });
  }

  async function uploadZipDirect(page: Page): Promise<void> {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-zip').click();

    const response = await page.request.get(ZIP_FILE_URL);
    const buffer = await response.body();

    await page.getByTestId('input-zip-file').setInputFiles({
      name: 'vuejs-app-final.zip',
      mimeType: 'application/zip',
      buffer,
    });

    const submitFileBtn = page.getByTestId('btn-zip-submit');
    await expect(submitFileBtn).toBeEnabled({ timeout: 60000 });
    await submitFileBtn.click();

    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toHaveValue('vuejs-app-final', { timeout: 15000 });
  }

  test.beforeEach(async ({ page }) => {
    await openCreateApplication(page);
  });

  test('3.1.1 - Create Application with Default Prefilled Values', async ({ page }) => {
    await uploadZipDirect(page);

    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toHaveValue('vuejs-app-final');
    await expect(page.getByTestId('input-replicas')).toHaveValue('1');

    const instanceTypeSelect = page.locator('select[formcontrolname="instanceType"]');
    await expect(instanceTypeSelect).toBeVisible();
    await expect(instanceTypeSelect.locator('option:checked')).toContainText('femto.m');

    await page.locator('input[formcontrolname="port"]').fill('3000');

    await expect(page.getByTestId('btn-next')).toBeEnabled();
    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  test('3.1.2 - Create Application with Edited Application Name', async ({ page }) => {
    await uploadZipDirect(page);

    const nameInput = page.locator('input[formcontrolname="name"]');
    await nameInput.fill('user-service-prod');
    await nameInput.blur();
    await expect(nameInput).toHaveValue('user-service-prod');

    await page.locator('input[formcontrolname="port"]').fill('3000');
    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  test('3.1.3 - Create Application with Multiple Replicas', async ({ page }) => {
    await uploadZipDirect(page);

    const replicasInput = page.getByTestId('input-replicas');
    await replicasInput.fill('3');
    await expect(replicasInput).toHaveValue('3');

    await page.locator('input[formcontrolname="port"]').fill('3000');
    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

});
