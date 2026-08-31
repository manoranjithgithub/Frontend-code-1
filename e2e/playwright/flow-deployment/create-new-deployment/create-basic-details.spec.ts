import { test, expect, Page } from '@playwright/test';
 
test.describe('Create New Deployment - General Details Phase', () => {
 
    test.slow();
 
    const ZIP_FILE_URL = 'https://nimbuz-users-artifacts.s3.ap-southeast-1.amazonaws.com/UI-Automation/vuejs-app-final.zip';
 
    async function loginIfRequired(page: Page) {
        if (page.url().includes('login')) {
            await page.locator('input[formcontrolname="username"]').fill('Testing');
            await page.locator('input[formcontrolname="password"]').fill('Test@123');
            await page.getByTestId('btn-login').click();
            await page.waitForURL(/.*\/projects.*/, { timeout: 60000 });
            await page.waitForLoadState('networkidle');
        }
    }
 
    test.beforeEach(async ({ page }, testInfo) => {
        if (testInfo.title.includes('3.1.8')) {
            await page.route(/\/project\/v1\/projects\/[^/?]+/, async (route) => {
                if (route.request().method() !== 'GET') {
                    await route.continue();
                    return;
                }
 
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        status: 'success',
                        data: {
                            id: 'mock-project-id',
                            name: 'mock-project',
                            github: true,
                            gitlab: false
                        }
                    })
                });
            });
 
            await page.route(/\/project\/v1\/environments.*projectId=/, async (route) => {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        status: 'success',
                        data: [{ id: 'mock-env-id', name: 'default', region: 'ap-south-1' }]
                    })
                });
            });
        }
 
        await page.goto('/projects');
        await page.waitForLoadState('domcontentloaded');
        await loginIfRequired(page);
        await page.waitForLoadState('networkidle');
 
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
 
    console.log('Starting ZIP upload flow from URL:', ZIP_FILE_URL);
 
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
    await expect(page.getByTestId('input-replicas'))
        .toHaveValue('1');
 
    await expect(
        page.locator('select[formcontrolname="instanceType"]')
    ).toBeVisible();
    const portInput = page.locator('input[formcontrolname="port"]');
    await portInput.fill('3000');
    await expect(page.getByTestId('btn-next'))
        .toBeEnabled();
    await page.getByTestId('btn-next').click();
    await expect(
   page.locator('.active').filter({ hasText: 'Environment variable' })
).toBeVisible({ timeout: 30000 });
});
 
    test('3.1.2 - Create Application With Edited Deployment Name', async ({ page }) => {
        await page.evaluate(() => { localStorage.setItem('availableDeployments', JSON.stringify([])); });
        await uploadZipDirect(page);
        const nameInput = page.locator('input[formcontrolname="name"]');
        await nameInput.fill('user-service-prod');
        await nameInput.blur();
        const portInput = page.locator('input[formcontrolname="port"]');
        await portInput.fill('8080');
        await page.getByTestId('btn-next').click();
        await expect(
   page.locator('.active').filter({ hasText: 'Environment variable' })
).toBeVisible({ timeout: 30000 });
 
    });
 
    test('3.1.3 - Create Application With Multiple Replicas', async ({ page }) => {
        await uploadZipDirect(page);
 
        const nameInput = page.locator('input[formcontrolname="name"]');
        await nameInput.fill(`replica-test-app-${Date.now()}`);
 
        const replicasInput = page.locator('input[formcontrolname="replicas"]');
        await replicasInput.fill('3');
 
        const portInput = page.locator('input[formcontrolname="port"]');
        await portInput.fill('8080');
 
        await page.getByTestId('btn-next').click();
 
        await expect(
   page.locator('.active').filter({ hasText: 'Environment variable' })
).toBeVisible({ timeout: 30000 });
 
    });
 
    test('3.1.4 - Create Application With Different Instance Type', async ({ page }) => {
        await uploadZipDirect(page);
 
        const nameInput = page.locator('input[formcontrolname="name"]');
        await nameInput.fill(`instance-test-app-${Date.now()}`);
 
        const portInput = page.locator('input[formcontrolname="port"]');
        await portInput.fill('8080');
 
        const instanceSelect = page.locator('select[formcontrolname="instanceType"]');
        await instanceSelect.selectOption({ index: 2 });
 
        await page.getByTestId('btn-next').click();
        await expect(
   page.locator('.active').filter({ hasText: 'Environment variable' })
).toBeVisible({ timeout: 30000 });
 
    });
 
    test('3.1.5 - Create Application with Optional Fields', async ({ page }) => {
        await uploadZipDirect(page);
 
        const nameInput = page.locator('input[formcontrolname="name"]');
        await nameInput.fill(`optional-test-app-${Date.now()}`);
 
        const portInput = page.locator('input[formcontrolname="port"]');
        await portInput.fill('8080');
 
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
 
    const nameInput = page.locator('input[formcontrolname="name"]');
    await nameInput.fill(`autoscaling-test-app-${Date.now()}`);
 
    const portInput = page.locator('input[formcontrolname="port"]');
    await portInput.fill('8080');
 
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
 
    const nameInput = page.locator('input[formcontrolname="name"]');
    await nameInput.fill(`disable-autoscale-app-${Date.now()}`);
 
    const portInput = page.locator('input[formcontrolname="port"]');
    await portInput.fill('8080');
 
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
    test('3.1.8 - Create Application with Folder Path (Mono Repo)', async ({ page }) => {
 
    await page.route(/\/integrations\/vcs\/resources.*type=repositories/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                status: 'success',
                data: [
                    {
                        id: 'mono-repo',
                        name: 'mono-repo',
                        full_name: 'example/mono-repo',
                        path_with_namespace: 'example/mono-repo',
                        webhook: false,
                        permission: true
                    }
                ]
            })
        });
    });
 
    await page.route(/\/integrations\/vcs\/resources.*type=branches/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                status: 'success',
                data: ['main', 'develop']
            })
        });
    });
 
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-github').click();
    const repoDropdown = page.locator(
        'select[formcontrolname="selectedRepo"]'
    );
    await expect(repoDropdown).toContainText('mono-repo', { timeout: 60000 });
    await repoDropdown.selectOption({ value: 'mono-repo' });
    const branchDropdown = page.locator(
        'select[formcontrolname="branchName"]'
    );
    await expect(branchDropdown)
        .toBeEnabled({ timeout: 60000 });
    await page.waitForFunction(() => {
 
        const dropdown = document.querySelector(
            'select[formcontrolname="branchName"]'
        ) as HTMLSelectElement;
 
        if (!dropdown) return false;
 
        return Array.from(dropdown.options)
            .some(option =>
                option.value &&
                option.value.trim() !== ''
            );
 
    }, { timeout: 60000 });
   const options = await branchDropdown.locator('option').allTextContents();
   console.log('Available branches:', options);
   await branchDropdown.selectOption({ value: 'main' });
   await expect(branchDropdown)
        .not.toHaveValue('');
   const nameInput = page.locator(
        'input[formcontrolname="name"]'
    );
 
    await nameInput.fill(`mono-repo-app-${Date.now()}`);
    const portInput = page.locator(
        'input[formcontrolname="port"]'
    );
    await portInput.fill('3000');
    await page.locator(
        'input[formcontrolname="folderPath"]'
    ).fill('frontend');
    await page.getByTestId('btn-next').click();
     await expect(
   page.locator('.active').filter({ hasText: 'Environment variable' })
).toBeVisible({ timeout: 30000 });
 
});
   
    test('3.1.9 - Create Application with Docker File Name', async ({ page }) => {
    await uploadZipDirect(page);
    const nameInput = page.locator('input[formcontrolname="name"]');
    await nameInput.fill(`dockerfile-test-app-${Date.now()}`);
    const portInput = page.locator('input[formcontrolname="port"]');
    await portInput.fill('8080');
    await page.locator('input[formcontrolname="dockerFileName"]').fill('Dockerfile.dev');
    await page.getByTestId('btn-next').click();
     await expect(
   page.locator('.active').filter({ hasText: 'Environment variable' })
).toBeVisible({ timeout: 30000 });
    });
    test('3.1.10 - Create Application with Folder Path and Docker File', async ({ page }) => {
 
    await page.route(/\/integrations\/vcs\/resources.*type=repositories/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                status: 'success',
                data: [
                    {
                        id: 'docker-repo',
                        name: 'docker-repo',
                        full_name: 'example/docker-repo',
                        path_with_namespace: 'example/docker-repo',
                        webhook: false,
                        permission: true,
                        contents: [
                            { name: 'backend', type: 'dir', path: 'backend' },
                            { name: 'Dockerfile', type: 'file', path: 'backend/Dockerfile' }
                        ]
                    }
                ]
            })
        });
    });
 
    await page.route(/\/integrations\/vcs\/resources.*type=branches/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                status: 'success',
                data: ['main', 'develop']
            })
        });
    });
 
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-github').click();
    const repoDropdown = page.locator('select[formcontrolname="selectedRepo"]');
    await expect(repoDropdown).toContainText('docker-repo', { timeout: 60000 });
    await repoDropdown.selectOption({ value: 'docker-repo' });
    const branchDropdown = page.locator('select[formcontrolname="branchName"]');
    await expect(branchDropdown).toBeEnabled({ timeout: 60000 });
    await page.waitForFunction(() => {
        const dropdown = document.querySelector('select[formcontrolname="branchName"]') as HTMLSelectElement;
        if (!dropdown) return false;
        return Array.from(dropdown.options).some(option => option.value && option.value.trim() !== '');
    }, { timeout: 60000 });
    await branchDropdown.selectOption({ value: 'main' });
    const nameInput = page.locator('input[formcontrolname="name"]');
    await nameInput.fill(`folder-docker-app-${Date.now()}`);
    const portInput = page.locator('input[formcontrolname="port"]');
    await portInput.fill('8080');
    await page.locator('input[formcontrolname="folderPath"]').fill('backend');
    await page.locator('input[formcontrolname="dockerFileName"]').fill('Dockerfile');
    await page.getByTestId('btn-next').click();
    await expect(page.locator('.active').filter({ hasText: 'Environment variable' })).toBeVisible({ timeout: 30000 });
    
});
    test('3.1.11 - Create Application Without Folder Path', async ({ page }) => {
 
    await page.route(/\/integrations\/vcs\/resources.*type=repositories/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                status: 'success',
                data: [
                    {
                        id: 'dockerfiles-repo',
                        name: 'dockerfiles-repo',
                        full_name: 'example/dockerfiles-repo',
                        path_with_namespace: 'example/dockerfiles-repo',
                        webhook: false,
                        permission: true,
                        contents: [
                            { name: 'Dockerfile', type: 'file', path: 'Dockerfile' },
                            { name: 'Dockerfile.dev', type: 'file', path: 'Dockerfile.dev' },
                            { name: 'Dockerfile.prod', type: 'file', path: 'Dockerfile.prod' }
                        ]
                    }
                ]
            })
        });
    });
 
    await page.route(/\/integrations\/vcs\/resources.*type=branches/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                status: 'success',
                data: ['main', 'develop']
            })
        });
    });
 
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-github').click();
    const repoDropdown = page.locator('select[formcontrolname="selectedRepo"]');
    await expect(repoDropdown).toContainText('dockerfiles-repo', { timeout: 60000 });
    await repoDropdown.selectOption({ value: 'dockerfiles-repo' });
    const branchDropdown = page.locator('select[formcontrolname="branchName"]');
    await expect(branchDropdown).toBeEnabled({ timeout: 60000 });
    await page.waitForFunction(() => {
        const dropdown = document.querySelector('select[formcontrolname="branchName"]') as HTMLSelectElement;
        if (!dropdown) return false;
        return Array.from(dropdown.options).some(option => option.value && option.value.trim() !== '');
    }, { timeout: 60000 });
    await branchDropdown.selectOption({ value: 'main' });
    const nameInput = page.locator('input[formcontrolname="name"]');
    await nameInput.fill(`default-folder-app-${Date.now()}`);
    const portInput = page.locator('input[formcontrolname="port"]');
    await portInput.fill('8080');
    await page.getByTestId('btn-next').click();
    await expect(page.locator('.active').filter({ hasText: 'Environment variable' })).toBeVisible({ timeout: 30000 });
 
});

test('3.1.12 - Create Application with Multiple Dockerfiles', async ({ page }) => {
 
    await page.route(/\/integrations\/vcs\/resources.*type=repositories/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                status: 'success',
                data: [
                    {
                        id: 'mono-repo',
                        name: 'mono-repo',
                        full_name: 'example/mono-repo',
                        path_with_namespace: 'example/mono-repo',
                        webhook: false,
                        permission: true,
                        contents: [
                            { name: 'src', type: 'dir', path: 'src' },
                            { name: 'backend', type: 'dir', path: 'src/backend' },
                            { name: 'frontend', type: 'dir', path: 'src/frontend' }
                        ]
                    }
                ]
            })
        });
    });
 
    await page.route(/\/integrations\/vcs\/resources.*type=branches/, async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                status: 'success',
                data: ['main', 'develop']
            })
        });
    });
 
    await page.getByTestId('select-type').click();
    await page.getByTestId('option-type-github').click();
    const repoDropdown = page.locator('select[formcontrolname="selectedRepo"]');
    await expect(repoDropdown).toContainText('mono-repo', { timeout: 60000 });
    await repoDropdown.selectOption({ value: 'mono-repo' });
    const branchDropdown = page.locator('select[formcontrolname="branchName"]');
    await expect(branchDropdown).toBeEnabled({ timeout: 60000 });
    await page.waitForFunction(() => {
        const dropdown = document.querySelector('select[formcontrolname="branchName"]') as HTMLSelectElement;
        if (!dropdown) return false;
        return Array.from(dropdown.options).some(option => option.value && option.value.trim() !== '');
    }, { timeout: 60000 });
 
    await branchDropdown.selectOption({ value: 'main' });
    const nameInput = page.locator('input[formcontrolname="name"]');
    await nameInput.fill(`multiple-dockerfile-app-${Date.now()}`);
    const portInput = page.locator('input[formcontrolname="port"]');
    await portInput.fill('8080');
    await page.getByTestId('btn-next').click();
    await expect(page.locator('.active').filter({ hasText: 'Environment variable' })).toBeVisible({ timeout: 30000 });
    
});
    test.describe('Negative Validations', () => {
 
    test('3.2.1 - Empty Application Name', async ({ page }) => {
 
    await uploadZipDirect(page);
    const nameInput = page.locator('input[formcontrolname="name"]');
    await nameInput.click();
    await nameInput.evaluate((element: HTMLInputElement) => {
        element.setSelectionRange(0, element.value.length);
    });
    await page.keyboard.press('Delete');
    await nameInput.evaluate((element: HTMLInputElement) => {
        element.value = '';
        element.dispatchEvent(new InputEvent('input', { bubbles: true, data: '' }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        element.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
    });
    await page.waitForTimeout(500);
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
     await nameInput.evaluate((element: HTMLInputElement) => {
         element.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'My_App!' }));
         element.dispatchEvent(new Event('change', { bubbles: true }));
         element.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
     });
     await page.waitForTimeout(500);
     await page.getByTestId('btn-next').click();
     await expect(page.getByTestId('error-name-pattern')).toContainText(/Application.*letters, numbers, or hyphens/i, { timeout: 15000 });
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
    await nameInput.evaluate((element: HTMLInputElement) => {
        element.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'this-application-name-exceeds-forty-characters' }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        element.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
    });
    await page.waitForTimeout(500);
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-name-maxlength')).toContainText('Maximum 40 characters allowed', { timeout: 15000 });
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
    await expect(page.getByTestId('error-replicas-min'))
        .toBeVisible({ timeout: 15000 });
 
});
    test('3.2.5 - Negative Replicas Value', async ({ page }) => {
    await uploadZipDirect(page);
    const replicasInput = page.locator('input[formcontrolname="replicas"]');
    await replicasInput.clear();
    await replicasInput.fill('-1');
    await replicasInput.blur();
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-replicas-min'))
        .toBeVisible({ timeout: 15000 });
 
});
    test('3.2.6 - Non-numeric Replicas Value', async ({ page }) => {
 
    await uploadZipDirect(page);
    const replicasInput = page.locator('input[formcontrolname="replicas"]');
    await replicasInput.clear();
    await replicasInput.fill('abc');
    await replicasInput.blur();
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-replicas-pattern'))
        .toBeVisible({ timeout: 15000 });
 
});
    test('3.2.7 - Invalid Port Number', async ({ page }) => {
 
    await uploadZipDirect(page);
    const portInput = page.locator('input[formcontrolname="port"]');
    await portInput.fill('0');
    await portInput.blur();
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-port-range'))
        .toBeVisible({ timeout: 15000 });
    await portInput.clear();
    await portInput.fill('70000');
    await portInput.blur();
    await expect(page.getByTestId('error-port-range'))
        .toBeVisible({ timeout: 15000 });
 
});
        // test('3.2.8 - Invalid Health Endpoint Format', async ({ page }) => {
        //     await uploadZipDirect(page);
        //     const healthInput = page.locator('input[formcontrolname="healthEndpoint"]');
 
        //     await healthInput.click();
        //     await healthInput.evaluate((element: HTMLInputElement) => {
        //         element.setSelectionRange(0, element.value.length);
        //     });
        //     await page.keyboard.press('Delete');
        //     await healthInput.fill('Health');
        //     await healthInput.evaluate((element: HTMLInputElement) => {
        //         element.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'Health' }));
        //         element.dispatchEvent(new Event('change', { bubbles: true }));
        //         element.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
        //     });
        //     await page.waitForTimeout(500);
        //     await page.getByTestId('btn-next').click();
        //     await expect(page.getByTestId('error-health-invalid')).toContainText(/Health endpoint.*start with \//, { timeout: 15000 });
        //     await expect(page.locator('.step.active .label')).toContainText('General', { timeout: 15000 });
        //     await expect(page.locator('.step.active .label')).not.toContainText('Environment variable', { timeout: 15000 });
        // });
 
test('3.2.10 - Invalid Folder Name (Handled in Build Logs)', async ({ page }) => {
 
    await uploadZipDirect(page);
    const folderInput = page.locator('input[formcontrolname="folderPath"]');
    await folderInput.fill('wrong-folder');
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-folder-path-maxlength'))
        .not.toBeVisible();
 
});
    test('3.2.11 - Invalid Docker File Name (Handled in Build Logs)', async ({ page }) => {
 
    await uploadZipDirect(page);
    const dockerInput = page.locator('input[formcontrolname="dockerFileName"]');
    await dockerInput.fill('WrongDockerfile');
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-docker-file-name-maxlength'))
        .not.toBeVisible();
});
   test('3.2.12 - Auto Scaling Enabled Without Min/Max Values', async ({ page }) => {
 
    await uploadZipDirect(page);
    await page.locator('span.slider').click();
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-hpamin-required'))
        .toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('error-hpamax-required'))
        .toBeVisible({ timeout: 15000 });
 
});
    test('3.2.13 - Min Replicas Less Than 1', async ({ page }) => {
 
    await uploadZipDirect(page);
    await page.locator('span.slider').click();
    const minReplicasInput = page.getByTestId('input-hpa-min');
    await minReplicasInput.fill('0');
    await minReplicasInput.blur();
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-hpamin-min'))
        .toBeVisible({ timeout: 15000 });
    await minReplicasInput.clear();
    await minReplicasInput.fill('-1');
    await minReplicasInput.blur();
    await expect(page.getByTestId('error-hpamin-min'))
        .toBeVisible({ timeout: 15000 });
});
    test('3.2.14 - Max Replicas Less Than Min Replicas', async ({ page }) => {
    await uploadZipDirect(page);
    await page.locator('span.slider').click();
    await page.getByTestId('input-hpa-min').fill('5');
    await page.getByTestId('input-hpa-max').fill('2');
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-hpamax-maxlessthanmin'))
        .toBeVisible({ timeout: 15000 });
});
    test('3.2.15 - Save & Continue Without Required Fields', async ({ page }) => {
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-type-required'))
        .toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('error-name-required'))
        .toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('step-label-general'))
        .toBeVisible();
});
    test('3.2.16 - Invalid Folder Path', async ({ page }) => {
    await uploadZipDirect(page);
    const folderInput = page.locator('input[formcontrolname="folderPath"]');
    await folderInput.fill('/invalid-folder');
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-folder-path-maxlength'))
        .not.toBeVisible();
});
 
test('3.2.17 - Invalid Docker File Name', async ({ page }) => {
 
    await uploadZipDirect(page);
    const dockerInput = page.locator('input[formcontrolname="dockerFileName"]');
    await dockerInput.fill('Dockerfile.invalid');
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-docker-file-name-maxlength'))
        .not.toBeVisible();
});
    test('3.2.18 - Docker File Not Present in Specified Folder', async ({ page }) => {
    await uploadZipDirect(page);
    const folderInput = page.locator('input[formcontrolname="folderPath"]');
    await folderInput.fill('/backend');
    const dockerInput = page.locator('input[formcontrolname="dockerFileName"]');
    await dockerInput.fill('Dockerfile.invalid');
    await page.getByTestId('btn-next').click();
    await expect(page.getByTestId('error-docker-file-name-maxlength'))
        .not.toBeVisible();
 
});
test('3.2.19 - Instance Type Required', async ({ page }) => {
 
    await uploadZipDirect(page);
 
    const instanceTypeDropdown =
        page.locator('select[formcontrolname="instanceType"]');
 
    await expect(instanceTypeDropdown).not.toHaveValue('');
 
    await page.getByTestId('btn-next').click();
 
    await expect(
        page.locator('.active').filter({ hasText: 'Environment variable' })
    ).toBeVisible({ timeout: 30000 });
});
     })
 
});
 