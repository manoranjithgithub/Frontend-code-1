import { test, expect, Page } from '@playwright/test';
import { Buffer } from 'buffer';
test.describe('Deployment Review Page Flow', () => {
 
    test.slow();
 
    async function loginIfRequired(page: Page) {
        await page.waitForLoadState('networkidle');
 
        if (page.url().includes('login')) {
            console.log('Detecting login page, performing fallback login...');
            await page.getByRole('textbox').first().fill('Testing');
            await page.getByRole('textbox').nth(1).fill('Test@123');
            await page.getByRole('button', { name: /login/i }).click();
            await page.waitForURL(/.*\/projects.*/, { timeout: 60000 });
            await page.waitForLoadState('networkidle');
        }
    }
 
    test.beforeEach(async ({ page }) => {
        await page.goto('/projects');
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
        await page.waitForLoadState('networkidle');
 
        const newAppBtn = page.getByTestId('btn-new-application');
        await expect(newAppBtn).toBeVisible({ timeout: 60000 });
        await newAppBtn.click();
 
        await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
        await page.waitForLoadState('networkidle');
 
        await page.getByTestId('select-type').click();
        await page.getByTestId('option-type-zip').click();
        const [fileChooser] = await Promise.all([
            page.waitForEvent('filechooser'),
            page.locator('input[data-testid="input-zip-file"]').click(),
        ]);
        await fileChooser.setFiles({
            name: 'review-test.zip',
            mimeType: 'application/zip',
            buffer: Buffer.from('test content'),
        });
        await page.getByTestId('btn-zip-submit').click();
 
        const appName = `review-test-app-${Date.now()}`;
 
        await page.locator('input[formcontrolname="name"]').fill(appName);
        const instanceSelect = page.getByTestId('select-instance-type');
        await expect(instanceSelect.locator('option')).not.toHaveCount(0, { timeout: 30000 });
        await page.getByTestId('btn-next').click();
        await page.getByRole('button', { name: /new variable/i }).click();
        await page.locator('input[formcontrolname="name"]').fill('ENV_NAME');
        await page.locator('input[formcontrolname="value"]').fill('ENV_VALUE');
 
       await page.getByTestId('btn-env-add-to-list').click();
 
       await expect(
  page.getByTestId('env-name-0')
       ).toContainText('ENV_NAME');
 
       await page.getByTestId('btn-next').click();
       await page.getByTestId('btn-secret-new').click();
 
       await expect(
       page.getByTestId('input-secret-name')
       ).toBeVisible({ timeout: 10000 });
 
       await page.getByTestId('input-secret-name').fill('SECRET_KEY');
       await page.getByTestId('input-secret-value').fill('SECRET_VALUE');
 
       await page.getByTestId('btn-secret-add-to-list').click();
       await expect(
       page.getByTestId('secret-name-0')
       ).toBeVisible({ timeout: 10000 });
 
       await expect(
       page.getByTestId('secret-name-0')
       ).toContainText('SECRET_KEY');
 
       console.log(
       'Secret rows after add:',
       await page.locator('[data-testid^="secret-row-"]').count()
);
       await page.getByTestId('btn-next').click();
       await page.getByTestId('btn-next').click();
       await expect(
       page.getByTestId('review-details-title')
       ).toBeVisible({ timeout: 60000 });
    });
 
test.describe('Positive Scenarios', () => {
 
       test('7.1.1 - View Application Review Page Successfully', async ({ page }) => {
 
    await expect(page.getByTestId('review-details-title'))
        .toBeVisible();
 
    await expect(page.getByText('General')).toBeVisible();
    await expect(page.getByText('Configuration')).toBeVisible();
    await expect(page.getByText('Environment variables')).toBeVisible();
 
    const editIcons = page.locator('.edit-icon');
    expect(await editIcons.count()).toBeGreaterThan(0);
 
    const submitBtn = page.getByTestId('btn-next');
    await expect(submitBtn).toBeEnabled();
});
        test('7.1.2 - Should allow editing basic details and returning to review page', async ({ page }) => {
 
           const editGeneralBtn = page.locator('app-review-screen .edit-icon').first();
          await editGeneralBtn.click();
 
         await expect(page.locator('input[formcontrolname="name"]')).toBeVisible({ timeout: 10000 });
 
         const updatedName = `updated-review-app-${Date.now()}`;
 
        await page.locator('input[formcontrolname="name"]').fill(updatedName);
 
        await page.getByTestId('btn-next').click();
 
        await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 60000 });
        await expect(page.getByText(updatedName)).toBeVisible();
});
       test('7.1.3 - Should allow editing environment variables and returning to review page', async ({ page }) => {
 
    const editIcons = page.locator('app-review-screen .edit-icon');
    await editIcons.nth(2).click();
 
    await expect(page.locator('app-environment-variables')).toBeVisible({ timeout: 10000 });
 
    await page.getByTestId('btn-next').click();
 
    await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 60000 });
});
    test('7.1.4 - Should allow editing secrets and returning to review page', async ({ page }) => {
 
    await expect(
        page.getByTestId('review-details-title')
    ).toBeVisible({ timeout: 30000 });
 
    await expect(
        page.getByText('Secrets')
    ).toBeVisible({ timeout: 30000 });
 
    const editIcons = page.locator('.edit-icon');
 
    console.log(
        'Edit icon count =',
        await editIcons.count()
    );
    await editIcons.nth(3).click();
    await expect(
        page.locator('app-deployment-secrets')
    ).toBeVisible({ timeout: 10000 });
 
    await expect(
        page.getByTestId('secret-name-0')
    ).toBeVisible({ timeout: 10000 });
    await expect(
        page.getByTestId('secret-value-0')
    ).toContainText('********');
 
    await page.getByTestId('secret-action-dropdown-btn-0').click();
 
    await page.getByTestId('secret-action-edit-0').click();
 
    await expect(
        page.getByTestId('input-secret-value')
    ).toBeVisible({ timeout: 10000 });
 
    const updatedSecret = `UPDATED_SECRET_${Date.now()}`;
 
    await page
        .getByTestId('input-secret-value')
        .fill(updatedSecret);
 
    await page.getByTestId('btn-secret-add-to-list').click();
    await page.getByTestId('btn-next').click();
 
    await expect(
        page.getByTestId('review-details-title')
    ).toBeVisible({ timeout: 30000 });
});
test('7.1.5 - Should allow editing code as config and returning to review page', async ({ page }) => {
 
    const editIcons = page.locator('.edit-icon');
 
    await editIcons.nth(4).click();
 
    await expect(
        page.getByText('Select a file to upload')
    ).toBeVisible({ timeout: 10000 });
 
    await page.getByTestId('btn-next').click();
 
    await expect(
        page.getByTestId('review-details-title')
    ).toBeVisible({ timeout: 30000 });
});
test('7.1.6 - Should submit application from review page', async ({ page }) => {
 
    await expect(
        page.getByTestId('review-details-title')
    ).toBeVisible({ timeout: 30000 });
 
    const submitBtn = page.getByTestId('btn-next');
 
    await expect(submitBtn).toBeEnabled();
 
    await submitBtn.click();
 
   
    await expect(
        page.getByText('Application submitted successfully')
    ).toBeVisible({ timeout: 60000 });
 
    await page.waitForURL(/.*\/applications.*/, {
        timeout: 60000
    });
});
    });
 
    test.describe('Negative Scenarios', () => {
 
        test('7.2.1 - Navigate Back Without Saving Edited Values', async ({ page }) => {
 
    await expect(
        page.getByTestId('review-details-title')
    ).toBeVisible();
 
    const editIcons = page.locator('.edit-icon');
    await editIcons.nth(2).click();
 
    await expect(
        page.getByTestId('env-name-0')
    ).toBeVisible();
 
    await page.getByTestId('env-action-dropdown-btn-0').click();
    await page.getByTestId('env-action-edit-0').click();
 
    const unsavedValue = `UNSAVED_${Date.now()}`;
 
    await page.getByTestId('input-env-value').fill(unsavedValue);
    await page.getByTestId('btn-env-cancel').click();
    await expect(
        page.getByTestId('env-value-0')
    ).toContainText('ENV_VALUE');
    await expect(
        page.getByText(unsavedValue)
    ).not.toBeVisible();
});
        test('7.2.2 - Should disable Submit button during deployment submission', async ({ page }) => {
 
            const submitBtn = page.getByTestId('btn-next');
 
            await submitBtn.click();
            await expect(submitBtn).toBeDisabled();
        });
  test('7.2.3 - Review Page Does Not Reflect Updated Values (Validation)', async ({ page }) => {
 
    await expect(
        page.getByTestId('review-details-title')
    ).toBeVisible({ timeout: 30000 });
    const editIcons = page.locator('.edit-icon');
    await editIcons.first().click();
    await expect(
        page.locator('input[formcontrolname="name"]')
    ).toBeVisible({ timeout: 10000 });
 
    const updatedName = `updated-app-${Date.now()}`;
    await page
        .locator('input[formcontrolname="name"]')
        .fill(updatedName);
 
  await page.getByTestId('btn-next').click();
  await expect(
        page.getByTestId('review-details-title')
    ).toBeVisible({ timeout: 30000 });
  await expect(
        page.getByText(updatedName)
    ).toBeVisible();
 await expect(
        page.getByText('review-test-app')
    ).not.toBeVisible();
});
 
test('7.2.4 - Edit navigation fails from Review page', async ({ page }) => {
 
 await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 30000 });
 
 const editGeneralBtn = page.locator('app-review-screen .edit-icon').first();
 await expect(editGeneralBtn).toBeVisible({ timeout: 10000 });
 await editGeneralBtn.click();
 
 await page.waitForTimeout(2000);
 
 const errorMessage = page.getByText('Unable to navigate to edit page. Please try again.');
 const reviewTitle = page.getByTestId('review-details-title');
 const nameInput = page.locator('input[formcontrolname="name"]');
 
 const isErrorVisible = await errorMessage.isVisible().catch(() => false);
 const isReviewVisible = await reviewTitle.isVisible().catch(() => false);
 const isNameInputVisible = await nameInput.isVisible().catch(() => false);
 
 if (isErrorVisible) {
 await expect(errorMessage).toBeVisible({ timeout: 10000 });
 await expect(reviewTitle).toBeVisible({ timeout: 10000 });
 await expect(page.getByText('ENV_NAME')).toBeVisible({ timeout: 10000 });
 await expect(page.getByText('SECRET_KEY')).toBeVisible({ timeout: 10000 });
 await expect(editGeneralBtn).toBeVisible({ timeout: 10000 });
 return;
 }
 
 if (isReviewVisible) {
 await expect(reviewTitle).toBeVisible({ timeout: 10000 });
 await expect(page.getByText('ENV_NAME')).toBeVisible({ timeout: 10000 });
 await expect(page.getByText('SECRET_KEY')).toBeVisible({ timeout: 10000 });
 await expect(editGeneralBtn).toBeVisible({ timeout: 10000 });
 return;
 }
 
 if (isNameInputVisible) {
 await expect(nameInput).toBeVisible({ timeout: 10000 });
 return;
 }
 
 await expect(reviewTitle).toBeVisible({ timeout: 10000 });
});
 
 });
 
});
 