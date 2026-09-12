import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend. The session comes from the `setup` project
 * (auth.setup.ts), so there is no token or policy seeding here, and the
 * `project` fixture gives each test its own real project that is deleted
 * afterwards.
 *
 * Everything asserted below happens before the wizard is submitted: the file
 * is only uploaded and the deployment only created on the final "Deploy" step,
 * which these tests never reach. That is why nothing here needs deployment
 * cleanup.
 */

test.describe('Create New Deployment - General Details Phase', () => {

  test.slow();

  const ZIP_FILE_URL = 'https://nimbuz-users-artifacts.s3.ap-southeast-1.amazonaws.com/UI-Automation/vuejs-app-final.zip';

  /**
   * Navigates by picking this test's own project by name. Using `.first()`
   * would land on whatever project the shared account happens to list first,
   * which another spec may be renaming or deleting at the time.
   */
  async function openCreateApplication(page: Page, project: CreatedProject) {
    await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });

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

  test.beforeEach(async ({ page, project }) => {
    await openCreateApplication(page, project);
  });

  async function uploadZipDirect(page: Page) {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-zip').click();

    const response = await page.request.get(ZIP_FILE_URL);
    const buffer = await response.body();

    const fileInput = page.getByTestId('input-zip-file');
    await fileInput.setInputFiles({
      name: 'vuejs-app-final.zip',
      mimeType: 'application/zip',
      buffer: buffer
    });

    const submitFileBtn = page.getByTestId('btn-zip-submit');
    await expect(submitFileBtn).toBeEnabled({ timeout: 60000 });
    await submitFileBtn.click();

    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toHaveValue('vuejs-app-final', { timeout: 15000 });
  }

  test('3.1.1 - Create Application with Default Prefilled Values', async ({ page }) => {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-zip').click();

    const response = await page.request.get(ZIP_FILE_URL);
    const buffer = await response.body();

    const fileInput = page.getByTestId('input-zip-file');
    await fileInput.setInputFiles({
      name: 'vuejs-app-final.zip',
      mimeType: 'application/zip',
      buffer: buffer
    });

    const submitFileBtn = page.getByTestId('btn-zip-submit');
    await expect(submitFileBtn).toBeEnabled({ timeout: 60000 });
    await submitFileBtn.click();

    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toHaveValue(/.+/);
    await expect(page.getByTestId('input-replicas')).toHaveValue('1');
    await expect(page.locator('select[formcontrolname="instanceType"]')).toBeVisible();

    await page.locator('input[formcontrolname="port"]').fill('3000');

    await expect(page.getByTestId('btn-next')).toBeEnabled();
    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  test('3.1.2 - Create Application With Edited Deployment Name', async ({ page }) => {
    await uploadZipDirect(page);

    const nameInput = page.locator('input[formcontrolname="name"]');
    await nameInput.fill('user-service-prod');
    await nameInput.blur();

    await page.locator('input[formcontrolname="port"]').fill('8080');
    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  test('3.1.3 - Create Application With Multiple Replicas', async ({ page }) => {
    await uploadZipDirect(page);

    await page.locator('input[formcontrolname="name"]').fill(`replica-test-app-${Date.now()}`);
    await page.locator('input[formcontrolname="replicas"]').fill('3');
    await page.locator('input[formcontrolname="port"]').fill('8080');

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  test('3.1.4 - Create Application With Different Instance Type', async ({ page }) => {
    await uploadZipDirect(page);

    await page.locator('input[formcontrolname="name"]').fill(`instance-test-app-${Date.now()}`);
    await page.locator('input[formcontrolname="port"]').fill('8080');
    await page.locator('select[formcontrolname="instanceType"]').selectOption({ index: 2 });

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  test('3.1.5 - Create Application with Optional Fields', async ({ page }) => {
    await uploadZipDirect(page);

    await page.locator('input[formcontrolname="name"]').fill(`optional-test-app-${Date.now()}`);
    await page.locator('input[formcontrolname="port"]').fill('8080');
    await page.locator('input[formcontrolname="folderPath"]').fill('users-service');
    await page.locator('input[formcontrolname="dockerFileName"]').fill('Dockerfile.dev');
    await page.locator('input[formcontrolname="healthEndpoint"]').fill('/health');

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  test('3.1.6 - Create Application with Auto Scaling Enabled', async ({ page }) => {
    await uploadZipDirect(page);

    await page.locator('input[formcontrolname="name"]').fill(`autoscaling-test-app-${Date.now()}`);
    await page.locator('input[formcontrolname="port"]').fill('8080');

    await page.locator('span.slider').click();

    await expect(page.getByTestId('input-hpa-min')).toBeVisible();
    await expect(page.getByTestId('input-hpa-max')).toBeVisible();

    await page.getByTestId('input-hpa-min').fill('2');
    await page.getByTestId('input-hpa-max').fill('5');

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  test('3.1.7 - Disable Auto Scaling After Enabling', async ({ page }) => {
    await uploadZipDirect(page);

    await page.locator('input[formcontrolname="name"]').fill(`disable-autoscale-app-${Date.now()}`);
    await page.locator('input[formcontrolname="port"]').fill('8080');

    await page.locator('span.slider').click();
    await expect(page.getByTestId('input-hpa-min')).toBeVisible();
    await expect(page.getByTestId('input-hpa-max')).toBeVisible();
    await page.getByTestId('input-hpa-min').fill('2');
    await page.getByTestId('input-hpa-max').fill('5');
    await page.locator('span.slider').click();

    await expect(page.getByTestId('input-hpa-min')).not.toBeVisible();
    await expect(page.getByTestId('input-hpa-max')).not.toBeVisible();

    await expect(page.getByTestId('input-replicas')).toBeVisible();
    await expect(page.getByTestId('input-replicas')).toHaveValue('1');

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  // Needs a GitHub account connected to the test project (a mono-repo with a
  // `frontend` folder) — the repository and branch dropdowns are populated from
  // the real VCS integration.
  test.fixme('3.1.8 - Create Application with Folder Path (Mono Repo)', async ({ page }) => {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-github').click();

    const repoDropdown = page.locator('select[formcontrolname="selectedRepo"]');
    await expect(repoDropdown).toBeVisible({ timeout: 60000 });
    await repoDropdown.selectOption({ index: 0 });

    const branchDropdown = page.locator('select[formcontrolname="branchName"]');
    await expect(branchDropdown).toBeEnabled({ timeout: 60000 });
    await branchDropdown.selectOption({ index: 0 });
    await expect(branchDropdown).not.toHaveValue('');

    await page.locator('input[formcontrolname="name"]').fill(`mono-repo-app-${Date.now()}`);
    await page.locator('input[formcontrolname="port"]').fill('3000');
    await page.locator('input[formcontrolname="folderPath"]').fill('frontend');

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  test('3.1.9 - Create Application with Docker File Name', async ({ page }) => {
    await uploadZipDirect(page);

    await page.locator('input[formcontrolname="name"]').fill(`dockerfile-test-app-${Date.now()}`);
    await page.locator('input[formcontrolname="port"]').fill('8080');
    await page.locator('input[formcontrolname="dockerFileName"]').fill('Dockerfile.dev');

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  // Needs a GitHub account connected to the test project holding a repository
  // with a `backend/Dockerfile`.
  test.fixme('3.1.10 - Create Application with Folder Path and Docker File', async ({ page }) => {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-github').click();

    const repoDropdown = page.locator('select[formcontrolname="selectedRepo"]');
    await expect(repoDropdown).toBeVisible({ timeout: 60000 });
    await repoDropdown.selectOption({ index: 0 });

    const branchDropdown = page.locator('select[formcontrolname="branchName"]');
    await expect(branchDropdown).toBeEnabled({ timeout: 60000 });
    await branchDropdown.selectOption({ index: 0 });

    await page.locator('input[formcontrolname="name"]').fill(`folder-docker-app-${Date.now()}`);
    await page.locator('input[formcontrolname="port"]').fill('8080');
    await page.locator('input[formcontrolname="folderPath"]').fill('backend');
    await page.locator('input[formcontrolname="dockerFileName"]').fill('Dockerfile');

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  // Needs a GitHub account connected to the test project holding a repository
  // with a Dockerfile at its root.
  test.fixme('3.1.11 - Create Application Without Folder Path', async ({ page }) => {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-github').click();

    const repoDropdown = page.locator('select[formcontrolname="selectedRepo"]');
    await expect(repoDropdown).toBeVisible({ timeout: 60000 });
    await repoDropdown.selectOption({ index: 0 });

    const branchDropdown = page.locator('select[formcontrolname="branchName"]');
    await expect(branchDropdown).toBeEnabled({ timeout: 60000 });
    await branchDropdown.selectOption({ index: 0 });

    await page.locator('input[formcontrolname="name"]').fill(`default-folder-app-${Date.now()}`);
    await page.locator('input[formcontrolname="port"]').fill('8080');

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  // Needs a GitHub account connected to the test project holding a mono-repo
  // that carries more than one Dockerfile.
  test.fixme('3.1.12 - Create Application with Multiple Dockerfiles', async ({ page }) => {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-github').click();

    const repoDropdown = page.locator('select[formcontrolname="selectedRepo"]');
    await expect(repoDropdown).toBeVisible({ timeout: 60000 });
    await repoDropdown.selectOption({ index: 0 });

    const branchDropdown = page.locator('select[formcontrolname="branchName"]');
    await expect(branchDropdown).toBeEnabled({ timeout: 60000 });
    await branchDropdown.selectOption({ index: 0 });

    await page.locator('input[formcontrolname="name"]').fill(`multiple-dockerfile-app-${Date.now()}`);
    await page.locator('input[formcontrolname="port"]').fill('8080');

    await page.getByTestId('btn-next').click();

    await expect(
      page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
  });

  /**
   * Form validation only — the wizard never advances, so nothing reaches the
   * backend and there is nothing to clean up.
   */
  test.describe('Negative Validations', () => {

    test('3.2.1 - Empty Application Name', async ({ page }) => {
      await uploadZipDirect(page);

      const nameInput = page.locator('input[formcontrolname="name"]');
      await nameInput.click();
      await nameInput.evaluate((element: HTMLInputElement) => {
        element.setSelectionRange(0, element.value.length);
      });
      await page.keyboard.press('Delete');
      // The prefilled name comes from the archive, so clearing it has to look
      // like a real edit for Angular to mark the control dirty.
      await nameInput.evaluate((element: HTMLInputElement) => {
        element.value = '';
        element.dispatchEvent(new InputEvent('input', { bubbles: true, data: '' }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        element.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
      });

      await page.getByTestId('btn-next').click();

      await expect(page.locator('.step.active .label')).toContainText('General', { timeout: 15000 });
      await expect(page.locator('.step.active .label')).not.toContainText('Environment variable', { timeout: 15000 });
      await expect(page.getByTestId('error-name-required')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.2 - Invalid Application Name Format', async ({ page }) => {
      await uploadZipDirect(page);

      const nameInput = page.locator('input[formcontrolname="name"]');
      await nameInput.click();
      await nameInput.evaluate((element: HTMLInputElement) => {
        element.setSelectionRange(0, element.value.length);
      });
      await page.keyboard.press('Delete');
      await nameInput.fill('My_App!');
      await nameInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-name-pattern'))
        .toContainText(/Application.*letters, numbers, or hyphens/i, { timeout: 15000 });
      await expect(page.locator('.step.active .label')).toContainText('General', { timeout: 15000 });
      await expect(page.locator('.step.active .label')).not.toContainText('Environment variable', { timeout: 15000 });
    });

    test('3.2.3 - Application Name Exceeds Maximum Length', async ({ page }) => {
      await uploadZipDirect(page);

      const nameInput = page.locator('input[formcontrolname="name"]');
      await nameInput.click();
      await nameInput.evaluate((element: HTMLInputElement) => {
        element.setSelectionRange(0, element.value.length);
      });
      await page.keyboard.press('Delete');
      await nameInput.fill('this-application-name-exceeds-forty-characters');
      await nameInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-name-maxlength'))
        .toContainText(/maximum 40 characters allowed/i, { timeout: 15000 });
      await expect(page.locator('.step.active .label')).toContainText('General', { timeout: 15000 });
      await expect(page.locator('.step.active .label')).not.toContainText('Environment variable', { timeout: 15000 });
    });

    test('3.2.4 - Replicas Set to Zero', async ({ page }) => {
      await uploadZipDirect(page);

      const replicasInput = page.locator('input[formcontrolname="replicas"]');
      await replicasInput.clear();
      await replicasInput.fill('0');
      await replicasInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-replicas-min')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.5 - Negative Replicas Value', async ({ page }) => {
      await uploadZipDirect(page);

      const replicasInput = page.locator('input[formcontrolname="replicas"]');
      await replicasInput.clear();
      await replicasInput.fill('-1');
      await replicasInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-replicas-min')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.6 - Non-numeric Replicas Value', async ({ page }) => {
      await uploadZipDirect(page);

      const replicasInput = page.locator('input[formcontrolname="replicas"]');
      await replicasInput.clear();
      await replicasInput.fill('abc');
      await replicasInput.blur();

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-replicas-pattern')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.7 - Invalid Port Number', async ({ page }) => {
      await uploadZipDirect(page);

      const portInput = page.locator('input[formcontrolname="port"]');
      await portInput.fill('0');
      await portInput.blur();

      await page.getByTestId('btn-next').click();
      await expect(page.getByTestId('error-port-range')).toBeVisible({ timeout: 15000 });

      await portInput.clear();
      await portInput.fill('70000');
      await portInput.blur();

      await expect(page.getByTestId('error-port-range')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.10 - Invalid Folder Name (Handled in Build Logs)', async ({ page }) => {
      await uploadZipDirect(page);

      await page.locator('input[formcontrolname="folderPath"]').fill('wrong-folder');
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-folder-path-maxlength')).not.toBeVisible();
    });

    test('3.2.11 - Invalid Docker File Name (Handled in Build Logs)', async ({ page }) => {
      await uploadZipDirect(page);

      await page.locator('input[formcontrolname="dockerFileName"]').fill('WrongDockerfile');
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-docker-file-name-maxlength')).not.toBeVisible();
    });

    test('3.2.12 - Auto Scaling Enabled Without Min/Max Values', async ({ page }) => {
      await uploadZipDirect(page);

      await page.locator('span.slider').click();
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-hpamin-required')).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('error-hpamax-required')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.13 - Min Replicas Less Than 1', async ({ page }) => {
      await uploadZipDirect(page);

      await page.locator('span.slider').click();

      const minReplicasInput = page.getByTestId('input-hpa-min');
      await minReplicasInput.fill('0');
      await minReplicasInput.blur();

      await page.getByTestId('btn-next').click();
      await expect(page.getByTestId('error-hpamin-min')).toBeVisible({ timeout: 15000 });

      await minReplicasInput.clear();
      await minReplicasInput.fill('-1');
      await minReplicasInput.blur();

      await expect(page.getByTestId('error-hpamin-min')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.14 - Max Replicas Less Than Min Replicas', async ({ page }) => {
      await uploadZipDirect(page);

      await page.locator('span.slider').click();
      await page.getByTestId('input-hpa-min').fill('5');
      await page.getByTestId('input-hpa-max').fill('2');

      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-hpamax-maxlessthanmin')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.15 - Save & Continue Without Required Fields', async ({ page }) => {
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-type-required')).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('error-name-required')).toBeVisible({ timeout: 15000 });
    });

    test('3.2.16 - Invalid Folder Path', async ({ page }) => {
      await uploadZipDirect(page);

      await page.locator('input[formcontrolname="folderPath"]').fill('/invalid-folder');
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-folder-path-maxlength')).not.toBeVisible();
    });

    test('3.2.17 - Invalid Docker File Name', async ({ page }) => {
      await uploadZipDirect(page);

      await page.locator('input[formcontrolname="dockerFileName"]').fill('Dockerfile.invalid');
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-docker-file-name-maxlength')).not.toBeVisible();
    });

    test('3.2.18 - Docker File Not Present in Specified Folder', async ({ page }) => {
      await uploadZipDirect(page);

      await page.locator('input[formcontrolname="folderPath"]').fill('/backend');
      await page.locator('input[formcontrolname="dockerFileName"]').fill('Dockerfile.invalid');
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-docker-file-name-maxlength')).not.toBeVisible();
    });

    test('3.2.19 - Instance Type Required', async ({ page }) => {
      await uploadZipDirect(page);

      await expect(page.locator('select[formcontrolname="instanceType"]')).not.toHaveValue('');

      await page.getByTestId('btn-next').click();

      await expect(
        page.locator('.active').filter({ hasText: 'Environment variable' })
      ).toBeVisible({ timeout: 30000 });
    });

  });

});
