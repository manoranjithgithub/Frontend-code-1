import { resolve } from 'node:path';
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


  const ZIP_FILE_PATH = resolve(__dirname, '../../../../test-data/test.zip');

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

    await page.goto('/applications', { waitUntil: 'domcontentloaded' });

    const newAppBtn = page.getByTestId('btn-new-application');
    await expect(newAppBtn).toBeVisible();
    await newAppBtn.click();

    await page.waitForURL(/.*\/create-application$/);
    await expect(page.getByTestId('select-type')).toBeVisible();
  }

  async function uploadZipDirect(page: Page): Promise<void> {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-zip').click();

    await page.getByTestId('input-zip-file').setInputFiles(ZIP_FILE_PATH);

    const submitFileBtn = page.getByTestId('btn-zip-submit');
    await expect(submitFileBtn).toBeEnabled();
    await submitFileBtn.click();

    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toHaveValue(/test/i);
  }

  test.beforeEach(async ({ page }) => {
    await openCreateApplication(page);
  });

  test('3.1.1 - Create Application with Default Prefilled Values', async ({ page }) => {
    await uploadZipDirect(page);

    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toHaveValue(/test/i);
    await expect(page.getByTestId('input-replicas')).toHaveValue('1');

    const instanceTypeSelect = page.locator('select[formcontrolname="instanceType"]');
    await expect(instanceTypeSelect).toBeVisible();
    await expect(instanceTypeSelect.locator('option:checked')).toContainText('femto.m');

    await page.locator('input[formcontrolname="port"]').fill('3000');

    await expect(page.getByTestId('btn-next')).toBeEnabled();
    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible();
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
    ).toBeVisible();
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
    ).toBeVisible();
  });

});
