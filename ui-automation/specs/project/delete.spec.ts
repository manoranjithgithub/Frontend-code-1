// import { test, expect } from '../../fixtures';

// /**
//  * Each test gets a freshly created real project from the `project` fixture and
//  * deletes it through the UI. The fixture's own teardown is best effort, so a
//  * test that deletes the project itself is not a problem.
//  */
// test.describe('3.1 - Scenarios Delete Project', () => {

//   test('3.1.1 – Delete Project from Project Header', async ({ page, project }) => {
//     await page.goto(`/projects/project-preferences?projectId=${project.id}`);

//     const headerDropdown = page.locator('.action-dropdown button.btn-icon');
//     await expect(headerDropdown).toBeVisible();
//     await headerDropdown.click();

//     const deleteOption = page.locator('.dropdown-item', { hasText: 'Delete' });
//     await expect(deleteOption).toBeVisible();
//     await deleteOption.click();

//     await expect(page.locator('h4')).toContainText('Delete');

//     const confirmInput = page.locator('input.form-control');
//     const confirmButton = page.locator('button', { hasText: 'Confirm' });

//     await expect(confirmButton).toBeDisabled();
//     await confirmInput.fill(project.name);
//     await expect(confirmButton).toBeEnabled();

//     await confirmButton.click();

//     await expect(page.locator('.toast-message')).toContainText(/deleted successfully/i);
//     await expect(page).toHaveURL(/.*\/projects/);
//   });

//   test('3.1.2 – Delete Project from Project Settings Page', async ({ page, project }) => {
//     await page.goto(`/projects/project-preferences?projectId=${project.id}`);

//     const footerDeleteBtn = page.locator('button.btn-outline-danger', { hasText: 'Delete Project' });
//     await footerDeleteBtn.scrollIntoViewIfNeeded();
//     await expect(footerDeleteBtn).toBeVisible();
//     await footerDeleteBtn.click();

//     await expect(page.locator('h4')).toContainText('Delete');

//     const confirmInput = page.locator('input.form-control');
//     const confirmButton = page.locator('button', { hasText: 'Confirm' });

//     await expect(confirmButton).toBeDisabled();
//     await confirmInput.fill(project.name);
//     await expect(confirmButton).toBeEnabled();

//     await confirmButton.click();

//     await expect(page.locator('.toast-message')).toContainText(/deleted successfully/i);
//     await expect(page).toHaveURL(/.*\/projects/);
//   });

// });
