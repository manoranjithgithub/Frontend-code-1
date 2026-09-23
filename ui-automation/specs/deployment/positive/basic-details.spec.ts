import { resolve } from 'node:path';
import { test, expect, Page } from '../../../fixtures';
import { readSharedProject, CreatedProject } from '../../../helpers/api';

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


    const ZIP_FILE_PATH = resolve(__dirname, '../../../test-data/test.zip');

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

    async function handleGithubOAuthIfNeeded(page: Page): Promise<void> {
        try {
            await page.waitForURL(/github\.com\/login/, { timeout: 5000 });
        } catch {
            return;
        }

        if (page.url().includes('github.com/login')) {
            const usernameInput = page.locator('input[name="login"], #login_field');
            if (await usernameInput.isVisible()) {
                await usernameInput.fill('manoranjithgithub');
                await page.locator('input[name="password"], #password').fill('Manoranjith.P@123');
                await page.locator('input[type="submit"][name="commit"]').click();
            }

            try {
                const authorizeBtn = page.locator('button[name="authorize"], #js-oauth-authorize-btn, button:has-text("Authorize")').first();
                if (await authorizeBtn.isVisible({ timeout: 10000 })) {
                    await authorizeBtn.click();
                }
            } catch {
                // Ignore if authorize button not present
            }

            await page.waitForURL(/.*\/create-application/, { timeout: 60000 });
        }
    }

    async function selectGithubRepoAndBranch(page: Page, repoName = 'Ui-Automation', branchName = 'running-app'): Promise<void> {
        await page.getByTestId('select-type').click();
        await page.getByTestId('option-type-github').click();

        await handleGithubOAuthIfNeeded(page);

        const repoSelect = page.getByTestId('select-repo');
        if (!(await repoSelect.isVisible({ timeout: 5000 }).catch(() => false))) {
            await page.getByTestId('select-type').click();
            await page.getByTestId('option-type-github').click();
        }

        // 1. Dynamic Repo Selection
        await expect(repoSelect).toBeVisible({ timeout: 60000 });
        await expect(repoSelect).not.toContainText('No Repo available', { timeout: 30000 });

        const targetRepoOption = repoSelect.locator('option').filter({ hasText: new RegExp(repoName, 'i') }).first();
        await expect(targetRepoOption).toBeAttached({ timeout: 30000 });
        const repoValue = await targetRepoOption.getAttribute('value');
        if (repoValue) {
            await repoSelect.selectOption(repoValue);
        } else {
            await repoSelect.selectOption({ label: repoName });
        }

        // 2. Dynamic Branch Selection
        const branchSelect = page.getByTestId('select-branch');
        await expect(branchSelect).toBeVisible({ timeout: 30000 });
        await expect(branchSelect).not.toContainText('No branches available', { timeout: 30000 });

        const targetBranchOption = branchSelect.locator('option').filter({ hasText: new RegExp(branchName, 'i') }).first();
        await expect(targetBranchOption).toBeAttached({ timeout: 30000 });
        const branchText = await targetBranchOption.textContent();
        if (branchText) {
            await branchSelect.selectOption({ label: branchText.trim() });
        } else {
            await branchSelect.selectOption({ label: branchName });
        }

        const nameInput = page.locator('input[formcontrolname="name"]');
        await expect(nameInput).toHaveValue(new RegExp(repoName, 'i'), { timeout: 15000 });
    }

    test.beforeEach(async ({ page }) => {
        await openCreateApplication(page);
    });

    test('3.1.1 - Create Application with Default Prefilled Values', async ({ page }) => {
        await selectGithubRepoAndBranch(page);

        const nameInput = page.locator('input[formcontrolname="name"]');
        await expect(nameInput).toHaveValue(/ui-automation/i);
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
        await selectGithubRepoAndBranch(page);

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
        await selectGithubRepoAndBranch(page);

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
