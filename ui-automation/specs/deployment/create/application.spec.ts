import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend with the session from the `setup` project.
 *
 * Every scenario in this file turns on the outcome of a real build — cancelled,
 * failed, or an application that already exists in the environment — and on a
 * GitHub account being connected to the project so the repository and branch
 * dropdowns populate. Neither can be arranged from the portal, so the cases are
 * parked as `test.fixme` with the precondition each one needs rather than being
 * faked. What runs for real is that the wizard opens in an empty project.
 */

test.describe('Create New Application Deployment Flow', () => {

  test.slow();

  async function navigateToCreateApplication(page: Page, project: CreatedProject) {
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
    await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

    const newAppBtn = page.getByTestId('btn-new-application');
    await expect(newAppBtn).toBeVisible({ timeout: 60000 });
    await newAppBtn.click();

    await page.waitForURL(/.*\/create-application.*/, { timeout: 60000 });
    await expect(page.getByTestId('select-type')).toBeVisible();
  }

  async function selectGitHubVCS(page: Page) {
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-github').click();

    // Repositories and branches are fetched from GitHub on demand, so these
    // dropdowns fill in well after the step itself is rendered.
    const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
    await expect(repoSelect).toBeVisible({ timeout: 30000 });
    await expect(repoSelect).not.toContainText('No Repo available', { timeout: 30000 });

    await expect(async () => {
      const count = await repoSelect.locator('option').count();
      expect(count).toBeGreaterThan(0);
    }).toPass({ timeout: 30000 });

    await repoSelect.selectOption({ index: 1 });

    const branchSelect = page.locator('select[formcontrolname="branchName"]');
    await expect(branchSelect).toBeVisible({ timeout: 30000 });
    await expect(branchSelect).not.toContainText('No branches available', { timeout: 30000 });

    await expect(async () => {
      const count = await branchSelect.locator('option').count();
      expect(count).toBeGreaterThan(0);
    }).toPass({ timeout: 30000 });

    await branchSelect.selectOption({ index: 0 });
  }

  async function fillGeneralDetails(page: Page, appName: string, options?: { folderPath?: string; dockerFileName?: string }) {
    const nameInput = page.locator('input[formcontrolname="name"]');
    await expect(nameInput).toBeVisible();
    await nameInput.fill(appName);
    await nameInput.blur();

    await page.locator('input[formcontrolname="port"]').fill('8080');

    if (options?.folderPath) {
      await page.locator('input[formcontrolname="folderPath"]').fill(options.folderPath);
    }

    if (options?.dockerFileName) {
      await page.locator('input[formcontrolname="dockerFileName"]').fill(options.dockerFileName);
    }

    const nextBtn = page.getByTestId('btn-next');
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();
  }

  async function completeWizardAndSubmit(page: Page) {
    const nextBtn = page.getByTestId('btn-next');

    await expect(nextBtn).toBeVisible();
    await nextBtn.click();

    await expect(nextBtn).toBeVisible();
    await nextBtn.click();

    await expect(nextBtn).toBeVisible();
    await nextBtn.click();

    await expect(page.getByTestId('review-details-title')).toBeVisible();
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();

    // Submitting hands the archive to the build pipeline, which the app waits on
    // before it routes back to the grid.
    await expect(page.getByText('Application submitted successfully')).toBeVisible({ timeout: 60000 });
    await page.waitForURL(/.*\/applications$/, { timeout: 60000 });
    await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });
  }

  async function getRowIdForApp(page: Page, appName: string): Promise<string> {
    const nameCell = page.getByTestId('ag-grid-table').locator('[col-id="name"]').filter({ hasText: appName }).first();
    await expect(nameCell).toBeVisible({ timeout: 35000 });

    const rowId = await nameCell.evaluate(el => el.parentElement?.getAttribute('row-id'));
    if (!rowId) {
      throw new Error(`Could not find row-id for application ${appName}`);
    }

    return rowId;
  }

  test.describe('Positive Scenarios', () => {

    test('8.1.0 – Create Application Wizard Opens in an Empty Project', async ({ page, project }) => {
      await navigateToCreateApplication(page, project);

      await expect(page.getByTestId('select-type')).toBeEnabled();
    });

    // Needs a GitHub account connected to the project and a build that can be
    // caught mid-flight so it can be cancelled.
    test.fixme('8.1.1 – Create New Application When Build is Cancelled', async ({ page, project }) => {
      const appName = `app-cancel-${Date.now()}`;

      await navigateToCreateApplication(page, project);
      await selectGitHubVCS(page);
      await fillGeneralDetails(page, appName);
      await completeWizardAndSubmit(page);

      const filterInput = page.locator('#filter-text-box');
      await expect(filterInput).toBeVisible();
      await filterInput.fill(appName);

      await page.getByText(appName).first().click();
      await page.waitForURL(/.*\/application-details.*/, { timeout: 60000 });

      const cancelBtn = page.getByText('Cancel Build');
      await expect(cancelBtn).toBeEnabled({ timeout: 60000 });
      await cancelBtn.click();

      const modal = page.getByTestId('deploy-confirmation-modal').first();
      await expect(modal).toBeVisible();
      await modal.getByTestId('deploy-confirmation-confirm-btn').click();
      await expect(modal).not.toBeVisible();

      // The pipeline reports the cancellation asynchronously.
      await expect(page.locator('.realse-status-header')).toContainText('cancelled', { ignoreCase: true, timeout: 60000 });

      await page.goto('/applications');
      await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

      await page.locator('#filter-text-box').fill(appName);
      const rowId = await getRowIdForApp(page, appName);

      await expect(page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="status"]`))
        .toContainText('not available', { ignoreCase: true });
      await expect(page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="releaseStatus"]`))
        .toContainText('cancelled', { ignoreCase: true });

      await page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [data-testid="deployment-action-dropdown-btn"]`).click();
      await expect(page.getByTestId('deployment-action-pause')).toBeHidden();
    });

    // Needs a GitHub account connected to the project holding a repository whose
    // build fails for real — the outcome is decided by the pipeline.
    test.fixme('8.1.2 – Create New Application When Build is Failed', async ({ page, project }) => {
      const appName = `app-fail-${Date.now()}`;

      await navigateToCreateApplication(page, project);
      await selectGitHubVCS(page);
      await fillGeneralDetails(page, appName, { dockerFileName: 'Dockerfile.invalid' });
      await completeWizardAndSubmit(page);

      const filterInput = page.locator('#filter-text-box');
      await expect(filterInput).toBeVisible();
      await filterInput.fill(appName);

      await page.getByText(appName).first().click();
      await page.waitForURL(/.*\/application-details.*/, { timeout: 60000 });

      // A real image build has to run to completion before it can report failure.
      await expect(page.locator('.realse-status-header')).toContainText('failed', { ignoreCase: true, timeout: 180000 });
      await expect(page.getByText('Failed to build an image. Please check the build logs for more details.')).toBeVisible();

      const viewLogsBtn = page.getByText('View logs');
      await expect(viewLogsBtn).toBeEnabled();
      await viewLogsBtn.click();

      const logsViewer = page.locator('app-log-viewer');
      await expect(logsViewer).toBeVisible();
      await expect(logsViewer).toContainText(/(error|fail|invalid|dockerfile|no logs available)/i, { timeout: 30000 });

      await page.keyboard.press('Escape');

      await page.goto('/applications');
      await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

      await page.locator('#filter-text-box').fill(appName);
      const rowId = await getRowIdForApp(page, appName);

      await expect(page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="status"]`))
        .toContainText('not available', { ignoreCase: true });
      await expect(page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="releaseStatus"]`))
        .toContainText('failed', { ignoreCase: true });

      await page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [data-testid="deployment-action-dropdown-btn"]`).click();
      await expect(page.getByTestId('deployment-action-pause')).toBeHidden();
    });

  });

  test.describe('Negative Scenarios', () => {

    // Needs a GitHub account connected to the project and a repository whose
    // build fails for real.
    test.fixme('8.2.1 – Create New Application Fails During Build', async ({ page, project }) => {
      const appName = `app-fail-${Date.now()}`;

      await navigateToCreateApplication(page, project);
      await selectGitHubVCS(page);
      await fillGeneralDetails(page, appName, { dockerFileName: 'Dockerfile.invalid' });
      await completeWizardAndSubmit(page);

      const filterInput = page.locator('#filter-text-box');
      await expect(filterInput).toBeVisible();
      await filterInput.fill(appName);

      await page.getByText(appName).first().click();
      await page.waitForURL(/.*\/application-details.*/, { timeout: 60000 });

      // A real image build has to run to completion before it can report failure.
      await expect(page.locator('.realse-status-header')).toContainText('failed', { ignoreCase: true, timeout: 180000 });
      await expect(page.getByText('Failed to build an image. Please check the build logs for more details.')).toBeVisible();

      const viewLogsBtn = page.getByText('View logs');
      await expect(viewLogsBtn).toBeEnabled();
      await viewLogsBtn.click();

      const logsViewer = page.locator('app-log-viewer');
      await expect(logsViewer).toBeVisible();
      await expect(logsViewer).toContainText(/(error|fail|invalid|dockerfile|no logs available)/i, { timeout: 30000 });

      await page.keyboard.press('Escape');

      await page.goto('/applications');
      await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

      await page.locator('#filter-text-box').fill(appName);
      const rowId = await getRowIdForApp(page, appName);

      await expect(page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="releaseStatus"]`))
        .toContainText('failed', { ignoreCase: true });
    });

    // Needs an application that already exists in the environment to collide
    // with, which in turn needs a real build to have created it.
    test.fixme('8.2.2 – Create New Application with Duplicate Name', async ({ page, project }) => {
      await navigateToCreateApplication(page, project);
      await page.goBack();

      const nameCell = page.getByTestId('ag-grid-table').locator('[row-index="0"] [col-id="name"]').first();
      await expect(nameCell).toBeVisible();
      const duplicateName = (await nameCell.textContent())?.trim();

      if (!duplicateName) {
        throw new Error('No existing deployment found to test duplicate name.');
      }

      const newAppBtn = page.getByTestId('btn-new-application');
      await expect(newAppBtn).toBeVisible();
      await newAppBtn.click();

      await page.waitForURL(/.*\/create-application.*/, { timeout: 60000 });
      await selectGitHubVCS(page);

      const nameInput = page.locator('input[formcontrolname="name"]');
      await expect(nameInput).toBeVisible();
      await nameInput.fill(duplicateName);
      await nameInput.blur();

      const errorMsg = page.getByTestId('error-name-validation');
      await expect(errorMsg).toContainText(/(already exists|already taken)/i);

      await page.getByTestId('btn-next').click();

      await expect(page.locator('input[formcontrolname="name"]')).toBeVisible();
      await expect(page.getByTestId('step-label-general')).toBeVisible();
    });

  });
});
