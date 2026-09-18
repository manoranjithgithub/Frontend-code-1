import { test, expect, Page } from '../../../../fixtures';
import { CreatedProject } from '../../../../helpers/api';
import { resolve } from 'node:path';

test.describe('Create Application - Basic Details Happy Flow', () => {
	test.slow();

	const SAMPLE_ZIP_PATH = resolve(__dirname, '../../../../test-data/sample1.zip');

	async function openCreateApplication(page: Page, project: CreatedProject) {
		await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });

		const projectCard = page.getByTestId('project-card').filter({ hasText: project.name });
		await expect(projectCard).toBeVisible({ timeout: 60000 });
		await projectCard.click();

		const environmentCard = page.getByTestId('environment-card').filter({ hasText: project.envName }).first();
		await expect(environmentCard).toBeVisible({ timeout: 60000 });
		await environmentCard.click();

		const proceedButton = page.getByTestId('proceed-btn');
		await expect(proceedButton).toBeEnabled({ timeout: 60000 });
		await proceedButton.click();

		await page.waitForURL(/.*\/applications$/, { timeout: 60000 });

		const newApplicationButton = page.getByTestId('btn-new-application');
		await expect(newApplicationButton).toBeVisible({ timeout: 60000 });
		await newApplicationButton.click();

		await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
		await expect(page.getByTestId('select-type')).toBeVisible({ timeout: 60000 });
	}

	async function uploadSampleZip(page: Page) {
		await page.getByTestId('select-type').click();
		await page.getByTestId('option-type-zip').click();
		await page.getByTestId('input-zip-file').setInputFiles(SAMPLE_ZIP_PATH);

		const submitFileButton = page.getByTestId('btn-zip-submit');
		await expect(submitFileButton).toBeEnabled({ timeout: 60000 });
		await submitFileButton.click();

		await expect(page.locator('input[formcontrolname="name"]')).toBeVisible({ timeout: 30000 });
	}

	async function expectEnvironmentVariablesStep(page: Page) {
		await expect(page.getByTestId('step-environment-variable')).toBeVisible({ timeout: 30000 });
	}

	test.beforeEach(async ({ page, project }) => {
		await openCreateApplication(page, project);
	});

	test('3.1.1 - Create Application with Default Prefilled Values', async ({ page }) => {
		await uploadSampleZip(page);

		const nameInput = page.locator('input[formcontrolname="name"]');
		const replicasInput = page.locator('input[formcontrolname="replicas"]');
		const instanceTypeSelect = page.locator('select[formcontrolname="instanceType"]');

		await expect(nameInput).toHaveValue(/.+/);
		await expect(replicasInput).toHaveValue('1');
		await expect(instanceTypeSelect.locator('option:checked')).toHaveText('femto.m');

		await page.locator('input[formcontrolname="port"]').fill('3000');

		const nextButton = page.getByTestId('btn-next');
		await expect(nextButton).toBeEnabled();
		await nextButton.click();

		await expectEnvironmentVariablesStep(page);
	});

	test('3.1.2 - Create Application with Edited Application Name', async ({ page }) => {
		await uploadSampleZip(page);

		const nameInput = page.locator('input[formcontrolname="name"]');
		await expect(nameInput).toHaveValue(/.+/);
		await nameInput.fill('user-service-prod');
		await nameInput.blur();

		await page.locator('input[formcontrolname="port"]').fill('3000');

		const nextButton = page.getByTestId('btn-next');
		await expect(nextButton).toBeEnabled();
		await nextButton.click();

		await expectEnvironmentVariablesStep(page);
	});
});
