import { test, expect, type Page } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

test.describe('Compressed File (ZIP/TAR) Deployment Flow', () => {

    test.beforeEach(async ({ page }) => {
        test.setTimeout(120000);
        await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });

        await page.waitForLoadState('networkidle');
        if (page.url().includes('login')) {
            await page.locator('input[formcontrolname="username"]').fill('Testing');
            await page.locator('input[formcontrolname="password"]').fill('Test@123');
            await page.getByTestId('btn-login').click();
            await page.waitForURL(/.*\/projects.*/, { timeout: 60000 });
            await page.waitForLoadState('networkidle');
        }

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
        await page.waitForLoadState('networkidle');

        const newAppBtn = page.getByTestId('btn-new-application');
        await expect(newAppBtn).toBeVisible({ timeout: 60000 });
        await newAppBtn.click();

        await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
        await page.waitForLoadState('networkidle');
    });

    test.describe('Positive Scenarios', () => {

        async function createCompletedDeployment(page: Page, appName: string, format: string) {
            await page.getByTestId('select-type').click();
            await page.getByTestId('option-type-zip').click();

            const fileInput = page.getByTestId('input-zip-file');
            const fileName = `shared-deploy-file.${format}`;
            const dummyPath = path.resolve(fileName);
            if (!fs.existsSync(dummyPath)) {
                fs.writeFileSync(dummyPath, `dummy ${format} content placeholder`);
            }

            await fileInput.setInputFiles(dummyPath);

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

            if (fs.existsSync(dummyPath)) fs.unlinkSync(dummyPath);
        }

        test('2.1.1 - Deployment via ZIP File', async ({ page }) => {
            const appName = `zip-app-${Date.now()}`;
            await createCompletedDeployment(page, appName, 'zip');
        });

        test('2.1.2 - Deployment via TAR File', async ({ page }) => {
            const appName = `tar-app-${Date.now()}`;
            await createCompletedDeployment(page, appName, 'tar');
        });

        test('2.1.3 - Multiple Deployments with Same File Name (Same Project)', async ({ page }) => {
            const appName1 = `sameproj1-${Date.now()}`;
            const appName2 = `sameproj2-${Date.now()}`;

            // 1st Deployment
            await createCompletedDeployment(page, appName1, 'zip');

            // 2nd Deployment
            await page.goto('/projects', { waitUntil: 'domcontentloaded' });
            await page.getByTestId('project-card').first().click();
            await page.getByTestId('environment-card').first().click();
            await page.getByTestId('proceed-btn').click();
            await page.getByTestId('btn-new-application').click();

            await createCompletedDeployment(page, appName2, 'zip');
        });

        test('2.1.4 - Multiple Deployments with Same File Name (Different Projects)', async ({ page }) => {
            const appName1 = `diffproj1-${Date.now()}`;
            const appName2 = `diffproj2-${Date.now()}`;

            // 1st Deployment
            await createCompletedDeployment(page, appName1, 'zip');

            // 2nd Deployment
            await page.goto('/projects', { waitUntil: 'domcontentloaded' });

            const projectCards = page.getByTestId('project-card');
            if (await projectCards.count() > 1) {
                await projectCards.nth(1).click();
                await page.getByTestId('environment-card').first().click();
            } else {
                await projectCards.first().click();
                const envCards = page.getByTestId('environment-card');
                if (await envCards.count() > 1) {
                    await envCards.nth(1).click();
                } else {
                    await envCards.first().click();
                }
            }

            await page.getByTestId('proceed-btn').click();
            await page.getByTestId('btn-new-application').click();

            await createCompletedDeployment(page, appName2, 'zip');
        });
    });

    test.describe('Negative Scenarios', () => {

        const supportedFormats = ['zip', 'tar'] as const;

        async function openZipUploadModal(page: Page) {
            await page.getByTestId('select-type').click();
            await page.getByTestId('option-type-zip').click();
            await expect(page.getByTestId('input-zip-file')).toBeVisible({ timeout: 15000 });
        }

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

        async function uploadPackage(page: Page, format: 'zip' | 'tar', fileName = `negative-${Date.now()}.${format}`) {
            await openZipUploadModal(page);
            const filePath = path.resolve(fileName);
            fs.writeFileSync(filePath, `dummy ${format} content placeholder`);

            try {
                await page.getByTestId('input-zip-file').setInputFiles(filePath);
                const submitFileBtn = page.getByTestId('btn-zip-submit');
                await expect(submitFileBtn).toBeEnabled({ timeout: 15000 });
                await submitFileBtn.click();
                await expect(page.locator('input[formcontrolname="name"]')).toBeVisible({ timeout: 15000 });
            } finally {
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            }
        }

        async function moveUploadedPackageToReview(page: Page, format: 'zip' | 'tar', appName: string) {
            await uploadPackage(page, format, `${appName}.${format}`);

            await page.locator('input[formcontrolname="name"]').fill(appName);
            const portInput = page.locator('input[formcontrolname="port"]');
            if (await portInput.isVisible()) {
                await portInput.fill('8080');
            }

            await page.getByTestId('btn-next').click();
            await page.getByTestId('btn-next').click();
            await page.getByTestId('btn-next').click();
            await page.getByTestId('btn-next').click();
            await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 60000 });
        }

        async function expectToast(page: Page, message: string) {
            await expect(page.locator('.toast-message, .toast-title, ngx-toastr').filter({ hasText: message }).first()).toBeVisible({ timeout: 30000 });
        }

        async function mockS3Upload(page: Page, status = 200) {
            await page.route(/\/artificat\?/, async route => {
                const requestUrl = new URL(route.request().url());
                const fileExtension = requestUrl.searchParams.get('fileExtension') || 'zip';
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        status: 'success',
                        data: {
                            uploadUrl: `https://s3.mock/upload-${fileExtension}`,
                            s3Key: `mock/uploads/app.${fileExtension}`,
                            contentType: fileExtension === 'zip' ? 'application/zip' : 'application/x-tar',
                        },
                    }),
                });
            });

            await page.route(/https:\/\/s3\.mock\/upload-.*/, async route => {
                await route.fulfill({ status, body: '' });
            });
        }

        async function mockBackendDeploymentFailure(page: Page, message: string) {
            await mockS3Upload(page);
            await page.route(/\/deployments\/?(\?.*)?$/, async route => {
                if (route.request().method() !== 'POST') {
                    await route.continue();
                    return;
                }

                await route.fulfill({
                    status: 400,
                    contentType: 'application/json',
                    body: JSON.stringify({ status: 'error', message }),
                });
            });
        }

        test('2.2.1 - Upload Without Selecting ZIP/TAR File', async ({ page }) => {
            await openZipUploadModal(page);
            await page.getByTestId('btn-zip-submit').click();

            await expect(page.getByRole('dialog').locator('.text-danger').filter({ hasText: 'Please choose a valid zip or tar file' })).toBeVisible();
            await expect(page).toHaveURL(/.*\/create-application$/);
        });

        test('2.2.2 - Close Dialog Box Without Selecting ZIP/TAR File', async ({ page }) => {
            await openZipUploadModal(page);
            await page.locator('.modal .btn-close').click();

            await expect(page.getByTestId('error-zip-file-required')).toContainText('Please choose a valid zip or tar file');
            await expect(page).toHaveURL(/.*\/create-application$/);
        });

        test('2.2.3 - Upload Invalid File Format', async ({ page }) => {
            await openZipUploadModal(page);
            const invalidFilePath = path.resolve('invalid-deploy-package.exe');
            fs.writeFileSync(invalidFilePath, 'invalid package');

            try {
                await page.getByTestId('input-zip-file').setInputFiles(invalidFilePath);

                await expect(page.locator('.text-danger').filter({ hasText: 'Invalid file type. Only .zip and .tar files are allowed.' })).toBeVisible();
                await expect(page.getByTestId('btn-zip-submit')).toBeDisabled();
            } finally {
                if (fs.existsSync(invalidFilePath)) fs.unlinkSync(invalidFilePath);
            }
        });

        for (const format of supportedFormats) {
            test(`2.2.${format === 'zip' ? '4' : '5'} - Empty ${format.toUpperCase()} File`, async ({ page }) => {
                await openZipUploadModal(page);
                const emptyFilePath = path.resolve(`empty-package.${format}`);
                fs.writeFileSync(emptyFilePath, '');

                try {
                    await page.getByTestId('input-zip-file').setInputFiles(emptyFilePath);

                    await expect(page.locator('.text-danger').filter({ hasText: 'Uploaded file is empty. Please upload a valid application package' })).toBeVisible();
                    await expect(page.getByTestId('btn-zip-submit')).toBeDisabled();
                } finally {
                    if (fs.existsSync(emptyFilePath)) fs.unlinkSync(emptyFilePath);
                }
            });

            test(`2.2.${format === 'zip' ? '7' : '8'} - Corrupted ${format.toUpperCase()} File`, async ({ page }) => {
                await mockBackendDeploymentFailure(page, 'Unable to extract the folder. The file appears to be corrupted.');
                await moveUploadedPackageToReview(page, format, `corrupted-${format}-${Date.now()}`);
                await page.getByTestId('btn-next').click();

                await expectToast(page, 'Error during deployment process');
                await expect(page).toHaveURL(/.*\/create-application$/);
            });

            test(`2.2.${format === 'zip' ? '10' : '11'} - ${format.toUpperCase()} File with Nested Folders Only`, async ({ page }) => {
                await mockBackendDeploymentFailure(page, 'Invalid application folder structure.');
                await moveUploadedPackageToReview(page, format, `nested-${format}-${Date.now()}`);
                await page.getByTestId('btn-next').click();

                await expectToast(page, 'Error during deployment process');
                await expect(page).toHaveURL(/.*\/create-application$/);
            });

            test(`2.2.${format === 'zip' ? '13' : '14'} - ${format.toUpperCase()} File Size Exceeds Allowed Limit`, async ({ page }) => {
                await openZipUploadModal(page);
                await setSyntheticFile(page, `huge.${format}`, 600 * 1024 * 1024);

                const errorMsg = page.locator('.text-danger').filter({ hasText: 'File size exceeds the allowed limit of 500MB' });
                await expect(errorMsg).toBeVisible();
                await expect(page.getByTestId('btn-zip-submit')).toBeDisabled();
            });

            test(`2.2.${format === 'zip' ? '16' : '17'} - ${format.toUpperCase()} Upload Fails During Submission`, async ({ page }) => {
                await mockS3Upload(page, 500);
                await moveUploadedPackageToReview(page, format, `upload-fail-${format}-${Date.now()}`);
                await page.getByTestId('btn-next').click();

                await expectToast(page, 'File upload failed. Please try again.');
                await expect(page).toHaveURL(/.*\/create-application$/);
            });
        }
    });
});
