// import { test, expect } from '../../fixtures';
// import { createEnvironment, deleteEnvironment, uniqueName } from '../../helpers/api';

// /**
//  * Runs against the real backend. The session comes from the `setup` project
//  * (auth.setup.ts), so there is no token or policy seeding here.
//  *
//  * Each test deletes a real environment through the UI. It is created alongside
//  * the project fixture's own environment so the project is never left without
//  * one, and it is removed by id afterwards in case the UI delete never ran.
//  */

// let doomedEnvironment: { id: string; name: string } | undefined;

// test.beforeEach(async ({ api, project }) => {
//   doomedEnvironment = await createEnvironment(api, {
//     projectId: project.id,
//     name: uniqueName('ui-automation-doomed'),
//   });
// });

// test.afterEach(async ({ api }) => {
//   // A no-op once the UI delete succeeded — deleteEnvironment is best effort.
//   if (doomedEnvironment) await deleteEnvironment(api, doomedEnvironment.id);
//   doomedEnvironment = undefined;
// });

// test.describe('3. Delete Environment', () => {

//   test('3.1.1 – Delete Environment Successfully from Project Settings Page', async ({ page, project }) => {
//     const envName = doomedEnvironment!.name;

//     await page.goto(`/projects/project-preferences?projectId=${project.id}`);
//     await expect(page.locator('h2.page-title')).toContainText('Project Preferences');

//     const envAccordionBtn = page.locator('button.accordion-button', { hasText: 'Environments' });
//     await expect(envAccordionBtn).toBeVisible();

//     if ((await envAccordionBtn.getAttribute('aria-expanded')) === 'false') {
//       await envAccordionBtn.click();
//     }

//     const envRow = page.locator('tr').filter({ hasText: envName }).first();
//     await expect(envRow).toBeVisible();

//     const dropdownBtn = envRow.locator('.custom-dropdown button');
//     await expect(dropdownBtn).toBeVisible();
//     await dropdownBtn.click();

//     const deleteOption = page.locator('a.custom-dropdown-item', { hasText: 'Delete' });
//     await expect(deleteOption).toBeVisible();
//     await deleteOption.click();

//     const modal = page.locator('app-confirmation-modal');
//     await expect(modal).toBeVisible();

//     await modal.locator('input').fill(envName);

//     const confirmBtn = modal.locator('button.btn-solid', { hasText: 'Confirm' });
//     await expect(confirmBtn).toBeEnabled();
//     await confirmBtn.click();

//     await expect(page.locator('.toast-message')).toContainText(/deleted successfully/i);
//     await expect(page.locator('tr').filter({ hasText: envName })).toHaveCount(0);
//   });

//   test('3.1.2 – Delete Environment Successfully from Environment Settings Page', async ({ page, project }) => {
//     const { id: envId, name: envName } = doomedEnvironment!;

//     await page.goto(
//       `/projects/environment-preferences?envName=${envName}&region=ap-south-1&envId=${envId}&projectId=${project.id}`
//     );

//     // The page header only shows the action menu once the environment has
//     // loaded, which is what puts the name in the title.
//     await expect(page.locator('.selectedItemFromCom')).toContainText(envName);

//     await page.locator('button.action-dropdown-toggle').click();

//     const deleteOption = page.locator('a.dropdown-item.delete-action', { hasText: 'Delete' });
//     await expect(deleteOption).toBeVisible();
//     await deleteOption.click();

//     const modal = page.locator('app-confirmation-modal');
//     await expect(modal).toBeVisible();

//     await modal.locator('input').fill(envName);

//     const confirmBtn = modal.locator('button.btn-solid', { hasText: 'Confirm' });
//     await expect(confirmBtn).toBeEnabled();
//     await confirmBtn.click();

//     await expect(page.locator('.toast-message')).toContainText(/deleted successfully/i);
//     await expect(page).toHaveURL(/\/projects$/);
//   });

// });
