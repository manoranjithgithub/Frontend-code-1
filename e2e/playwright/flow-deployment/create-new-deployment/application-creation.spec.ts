import { test, expect, Page } from '@playwright/test';

test.describe('Create New Application Deployment Flow', () => {

    test.slow();

    async function loginIfRequired(page: Page) {
        // Wait for either the projects page to load or redirect to login page
        await Promise.race([
            page.locator('input[formcontrolname="username"]').waitFor({ state: 'visible', timeout: 15000 }).catch(() => { }),
            page.getByTestId('project-card').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => { })
        ]);

        if (await page.locator('input[formcontrolname="username"]').isVisible()) {
            await page.locator('input[formcontrolname="username"]').fill('Testing');
            await page.locator('input[formcontrolname="password"]').fill('Test@123');
            await page.getByTestId('btn-login').click();
            await page.waitForURL(/.*\/projects.*/, { timeout: 60000 });
            await page.waitForLoadState('domcontentloaded');
        }
    }

    async function navigateToCreateApplication(page: Page) {
        await page.goto('/projects');
        await page.waitForLoadState('domcontentloaded');
        await loginIfRequired(page);

        const projectCard = page.getByTestId('project-card').first();
        await expect(projectCard).toBeVisible({ timeout: 60000 });
        await projectCard.click();

        const envCard = page.getByTestId('environment-card').first();
        await expect(envCard).toBeVisible({ timeout: 60000 });
        await envCard.click();

        const proceedBtn = page.getByTestId('proceed-btn');
        await expect(proceedBtn).toBeEnabled({ timeout: 60000 });
        await proceedBtn.click();

        await page.waitForURL(/.*\/applications$/, { timeout: 60000 });
        await page.waitForLoadState('domcontentloaded');
        await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

        const newAppBtn = page.getByTestId('btn-new-application');
        await expect(newAppBtn).toBeVisible({ timeout: 60000 });
        await newAppBtn.click();

        await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
        await page.waitForLoadState('domcontentloaded');
    }

    async function selectGitHubVCS(page: Page) {
        await page.getByTestId('select-type').click();
        await page.getByTestId('option-type-github').click();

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

        const portInput = page.locator('input[formcontrolname="port"]');
        await portInput.fill('8080');

        if (options?.folderPath) {
            const folderInput = page.locator('input[formcontrolname="folderPath"]');
            await folderInput.fill(options.folderPath);
        }

        if (options?.dockerFileName) {
            const dockerInput = page.locator('input[formcontrolname="dockerFileName"]');
            await dockerInput.fill(options.dockerFileName);
        }

        const nextBtn = page.getByTestId('btn-next');
        await expect(nextBtn).toBeEnabled();
        await nextBtn.click();
    }

    async function completeWizardAndSubmit(page: Page) {
        // Step 2: Env Variables
        const nextBtn1 = page.getByTestId('btn-next');
        await expect(nextBtn1).toBeVisible({ timeout: 30000 });
        await nextBtn1.click();

        // Step 3: Secrets
        const nextBtn2 = page.getByTestId('btn-next');
        await expect(nextBtn2).toBeVisible({ timeout: 30000 });
        await nextBtn2.click();

        // Step 4: Code as Config
        const nextBtn3 = page.getByTestId('btn-next');
        await expect(nextBtn3).toBeVisible({ timeout: 30000 });
        await nextBtn3.click();

        // Step 5: Review details page
        await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 30000 });
        const submitBtn = page.getByTestId('btn-next');
        await expect(submitBtn).toBeEnabled();
        await submitBtn.click();

        // Wait for redirect to applications table
        await expect(page.getByText('Application submitted successfully')).toBeVisible({ timeout: 60000 });
        await page.waitForURL(/.*\/applications$/, { timeout: 60000 });
        await page.waitForLoadState('domcontentloaded');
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

        test('8.1.1 – Create New Application When Build is Cancelled', async ({ page }) => {
            const appName = `app-cancel-${Date.now()}`;

            // 1. Navigate and fill required info
            await navigateToCreateApplication(page);
            await selectGitHubVCS(page);
            await fillGeneralDetails(page, appName);
            await completeWizardAndSubmit(page);

            // 2. Click the application row/link to open details
            const filterInput1 = page.locator('#filter-text-box');
            await expect(filterInput1).toBeVisible({ timeout: 30000 });
            await filterInput1.fill(appName);

            await page.getByText(appName).first().click();
            await page.waitForURL(/.*\/application-details.*/, { timeout: 60000 });
            await page.waitForLoadState('domcontentloaded');

            // 3. Cancel the build while in building stage
            const cancelBtn = page.getByText('Cancel Build');
            await expect(cancelBtn).toBeVisible({ timeout: 60000 });
            await expect(cancelBtn).toBeEnabled({ timeout: 60000 });
            await cancelBtn.click();

            const modal = page.getByTestId('deploy-confirmation-modal').first();
            await expect(modal).toBeVisible({ timeout: 10000 });
            const confirmBtn = modal.getByTestId('deploy-confirmation-confirm-btn');
            await expect(confirmBtn).toBeEnabled({ timeout: 10000 });
            await confirmBtn.click();

            // Wait for modal to close and status to show cancelled
            await expect(modal).not.toBeVisible({ timeout: 20000 });

            const statusHeader = page.locator('.realse-status-header');
            await expect(statusHeader).toContainText('cancelled', { ignoreCase: true, timeout: 60000 });

            // 4. Return to applications list page and verify outcome
            await page.goto('/applications');
            await page.waitForURL(/.*\/applications$/, { timeout: 60000 });
            await page.waitForLoadState('domcontentloaded');
            await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

            const filterInput2 = page.locator('#filter-text-box');
            await expect(filterInput2).toBeVisible({ timeout: 30000 });
            await filterInput2.fill(appName);

            const rowId = await getRowIdForApp(page, appName);

            const appStatusCell = page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="status"]`);
            await expect(appStatusCell).toContainText('not available', { ignoreCase: true, timeout: 30000 });

            const releaseStatusCell = page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="releaseStatus"]`);
            await expect(releaseStatusCell).toContainText('cancelled', { ignoreCase: true, timeout: 30000 });

            // 5. Open actions dropdown and verify Pause option is hidden
            const actionBtn = page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [data-testid="deployment-action-dropdown-btn"]`);
            await expect(actionBtn).toBeVisible();
            await actionBtn.click();

            const pauseOption = page.getByTestId('deployment-action-pause');
            await expect(pauseOption).toBeHidden();
        });

        test('8.1.2 – Create New Application When Build is Failed', async ({ page }) => {
            const appName = `app-fail-${Date.now()}`;

            // 1. Navigate and fill details with invalid Dockerfile to trigger real build failure
            await navigateToCreateApplication(page);
            await selectGitHubVCS(page);
            await fillGeneralDetails(page, appName, { dockerFileName: 'Dockerfile.invalid' });
            await completeWizardAndSubmit(page);

            // 2. Click the application row/link to open details
            const filterInput1 = page.locator('#filter-text-box');
            await expect(filterInput1).toBeVisible({ timeout: 30000 });
            await filterInput1.fill(appName);

            await page.getByText(appName).first().click();
            await page.waitForURL(/.*\/application-details.*/, { timeout: 60000 });
            await page.waitForLoadState('domcontentloaded');

            // 3. Wait for the build to fail on backend
            const statusHeader = page.locator('.realse-status-header');
            await expect(statusHeader).toContainText('failed', { ignoreCase: true, timeout: 180000 });

            // Verify the failure message is displayed in the timeline UI
            await expect(page.getByText('Failed to build an image. Please check the build logs for more details.')).toBeVisible({ timeout: 30000 });

            // 4. View logs and check for failure reason/errors
            const viewLogsBtn = page.getByText('View logs');
            await expect(viewLogsBtn).toBeEnabled({ timeout: 30000 });
            await viewLogsBtn.click();

            const logsViewer = page.locator('app-log-viewer');
            await expect(logsViewer).toBeVisible({ timeout: 30000 });
            await expect(logsViewer).toContainText(/(error|fail|invalid|dockerfile|no logs available)/i, { timeout: 30000 });

            // Close logs modal
            const closeBtn = page.locator('app-modal button[aria-label="Close"]').first();
            if (await closeBtn.isVisible()) {
                await closeBtn.click();
            } else {
                await page.keyboard.press('Escape');
            }

            // 5. Navigate to deployments grid and check status and pause option
            await page.goto('/applications');
            await page.waitForURL(/.*\/applications$/, { timeout: 60000 });
            await page.waitForLoadState('domcontentloaded');
            await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

            const filterInput2 = page.locator('#filter-text-box');
            await expect(filterInput2).toBeVisible({ timeout: 30000 });
            await filterInput2.fill(appName);

            const rowId = await getRowIdForApp(page, appName);

            const appStatusCell = page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="status"]`);
            await expect(appStatusCell).toContainText('not available', { ignoreCase: true, timeout: 30000 });

            const releaseStatusCell = page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="releaseStatus"]`);
            await expect(releaseStatusCell).toContainText('failed', { ignoreCase: true, timeout: 30000 });

            const actionBtn = page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [data-testid="deployment-action-dropdown-btn"]`);
            await expect(actionBtn).toBeVisible();
            await actionBtn.click();

            const pauseOption = page.getByTestId('deployment-action-pause');
            await expect(pauseOption).toBeHidden();
        });

    });

    test.describe('Negative Scenarios', () => {

        test('8.2.1 – Create New Application Fails During Build', async ({ page }) => {
            const appName = `app-fail-${Date.now()}`;

            // 1. Navigate and fill details with invalid Dockerfile to trigger real build failure
            await navigateToCreateApplication(page);
            await selectGitHubVCS(page);
            await fillGeneralDetails(page, appName, { dockerFileName: 'Dockerfile.invalid' });
            await completeWizardAndSubmit(page);

            // 2. Click the application row/link to open details
            const filterInput1 = page.locator('#filter-text-box');
            await expect(filterInput1).toBeVisible({ timeout: 30000 });
            await filterInput1.fill(appName);

            await page.getByText(appName).first().click();
            await page.waitForURL(/.*\/application-details.*/, { timeout: 60000 });
            await page.waitForLoadState('domcontentloaded');

            // 3. Wait for the build to fail on backend
            const statusHeader = page.locator('.realse-status-header');
            await expect(statusHeader).toContainText('failed', { ignoreCase: true, timeout: 180000 });

            // Verify the failure message is displayed in the timeline UI
            await expect(page.getByText('Failed to build an image. Please check the build logs for more details.')).toBeVisible({ timeout: 30000 });

            // 4. View logs and check for failure reason/errors
            const viewLogsBtn = page.getByText('View logs');
            await expect(viewLogsBtn).toBeEnabled({ timeout: 30000 });
            await viewLogsBtn.click();

            const logsViewer = page.locator('app-log-viewer');
            await expect(logsViewer).toBeVisible({ timeout: 30000 });
            await expect(logsViewer).toContainText(/(error|fail|invalid|dockerfile|no logs available)/i, { timeout: 30000 });

            // Close logs modal
            const closeBtn = page.locator('app-modal button[aria-label="Close"]').first();
            if (await closeBtn.isVisible()) {
                await closeBtn.click();
            } else {
                await page.keyboard.press('Escape');
            }

            // 5. Navigate to deployments grid and check status
            await page.goto('/applications');
            await page.waitForURL(/.*\/applications$/, { timeout: 60000 });
            await page.waitForLoadState('domcontentloaded');
            await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

            const filterInput2 = page.locator('#filter-text-box');
            await expect(filterInput2).toBeVisible({ timeout: 30000 });
            await filterInput2.fill(appName);

            const rowId = await getRowIdForApp(page, appName);

            const appStatusCell = page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="status"]`);
            await expect(appStatusCell).toContainText('not available', { ignoreCase: true, timeout: 30000 });

            const releaseStatusCell = page.getByTestId('ag-grid-table').locator(`[row-id="${rowId}"] [col-id="releaseStatus"]`);
            await expect(releaseStatusCell).toContainText('failed', { ignoreCase: true, timeout: 30000 });
        });

        test('8.2.2 – Create New Application with Duplicate Name', async ({ page }) => {
            // 1. Log in and go to applications grid to grab a real existing application name
            await page.goto('/projects');
            await page.waitForLoadState('domcontentloaded');
            await loginIfRequired(page);

            const projectCard = page.getByTestId('project-card').first();
            await expect(projectCard).toBeVisible({ timeout: 60000 });
            await projectCard.click();

            const envCard = page.getByTestId('environment-card').first();
            await expect(envCard).toBeVisible({ timeout: 60000 });
            await envCard.click();

            const proceedBtn = page.getByTestId('proceed-btn');
            await expect(proceedBtn).toBeEnabled({ timeout: 60000 });
            await proceedBtn.click();

            await page.waitForURL(/.*\/applications$/, { timeout: 60000 });
            await page.waitForLoadState('domcontentloaded');
            await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });

            const nameCell = page.getByTestId('ag-grid-table').locator('[row-index="0"] [col-id="name"]').first();
            await expect(nameCell).toBeVisible({ timeout: 30000 });
            await expect(nameCell).not.toBeEmpty({ timeout: 20000 });
            const duplicateName = (await nameCell.textContent())?.trim();

            if (!duplicateName) {
                throw new Error('No existing deployment found to test duplicate name.');
            }

            // 2. Click New Application to open the wizard
            const newAppBtn = page.getByTestId('btn-new-application');
            await expect(newAppBtn).toBeVisible({ timeout: 60000 });
            await newAppBtn.click();

            await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
            await page.waitForLoadState('domcontentloaded');

            // 3. Fill details with duplicate name
            await selectGitHubVCS(page);

            const nameInput = page.locator('input[formcontrolname="name"]');
            await expect(nameInput).toBeVisible();
            await nameInput.fill(duplicateName);
            await nameInput.blur();

            // 4. Verify duplicate validation error
            const errorMsg = page.getByTestId('error-name-validation');
            await expect(errorMsg).toBeVisible({ timeout: 30000 });
            const text = await errorMsg.textContent();
            expect(text).toMatch(/(already exists|already taken)/i);

            // 5. Verify wizard next step is blocked
            const nextBtn = page.getByTestId('btn-next');
            await nextBtn.click();

            await expect(page.locator('input[formcontrolname="name"]')).toBeVisible();
            await expect(page.getByTestId('step-label-general')).toBeVisible();
        });

    });
});


