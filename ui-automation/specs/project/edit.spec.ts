// import { test, expect, Page } from '../../fixtures';
// import { uniqueName } from '../../helpers/api';

// /**
//  * Runs against the real backend. The `project` fixture creates a real project
//  * per test and deletes it afterwards by id, so renaming it mid-test is safe.
//  *
//  * Renames use unique names because the account is shared and project names
//  * must not collide.
//  */

// async function openProjectPreferences(page: Page, projectId: string, projectName: string) {
//   await page.goto(`/projects/project-preferences?projectId=${projectId}`);
//   await expect(page.locator('.field-value', { hasText: projectName })).toBeVisible();
// }

// function editButton(page: Page) {
//   return page.locator('button.btn-edit', { hasText: 'edit' });
// }

// function saveButton(page: Page) {
//   return page.locator('button.btn-edit', { hasText: 'Save' });
// }

// test.describe('2.1 - Positive Edit Project', () => {

//   test('2.1.1 – Edit Project Name and Description Successfully', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await editButton(page).click();

//     const projectNameInput = page.locator('input[formcontrolname="projectName"]');
//     await expect(projectNameInput).toBeVisible();
//     await projectNameInput.clear();
//     await projectNameInput.fill(uniqueName('updated-project'));

//     const descInput = page.locator('textarea[formcontrolname="description"]');
//     await descInput.clear();
//     await descInput.fill('Updated project description');

//     await saveButton(page).click();

//     await expect(page.locator('.toast-message')).toContainText(/updated successfully/i);
//   });

//   test('2.1.2 – Valid Project Name Length (Minimum 3 Characters)', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await editButton(page).click();

//     const projectNameInput = page.locator('input[formcontrolname="projectName"]');
//     await projectNameInput.clear();
//     // Shortest name the form accepts, still unique enough for a shared account.
//     await projectNameInput.fill(`a${Date.now().toString(36).slice(-2)}`);

//     await expect(saveButton(page)).toBeEnabled();
//     await saveButton(page).click();

//     await expect(page.locator('.toast-message')).toContainText(/updated successfully/i);
//   });

//   test('2.1.3 – Valid Project Name Length (Maximum Allowed)', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await editButton(page).click();

//     const suffix = uniqueName('x');
//     const maxName = `${'a'.repeat(40 - suffix.length)}${suffix}`;

//     const projectNameInput = page.locator('input[formcontrolname="projectName"]');
//     await projectNameInput.clear();
//     await projectNameInput.fill(maxName);

//     await expect(saveButton(page)).toBeEnabled();
//     await saveButton(page).click();

//     await expect(page.locator('.toast-message')).toContainText(/updated successfully/i);
//   });

//   test('2.1.4 – Valid Project Name Format (Letters, Numbers, Hyphens Only)', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await editButton(page).click();

//     const projectNameInput = page.locator('input[formcontrolname="projectName"]');
//     await projectNameInput.clear();
//     await projectNameInput.fill(uniqueName('Project-123'));

//     await expect(saveButton(page)).toBeEnabled();
//     await saveButton(page).click();

//     await expect(page.locator('.toast-message')).toContainText(/updated successfully/i);
//   });

//   test('2.1.5 – Project Name Provided (Required Field Validation)', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await editButton(page).click();

//     const projectNameInput = page.locator('input[formcontrolname="projectName"]');
//     await projectNameInput.clear();
//     await projectNameInput.fill(uniqueName('MyProject'));

//     await expect(saveButton(page)).toBeEnabled();
//     await saveButton(page).click();

//     await expect(page.locator('.toast-message')).toContainText(/updated successfully/i);
//   });

//   test('2.1.6 – Valid Description Length and Empty Description Allowed', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await editButton(page).click();

//     await page.locator('textarea[formcontrolname="description"]').clear();

//     await expect(saveButton(page)).toBeEnabled();
//     await saveButton(page).click();

//     await expect(page.locator('.toast-message')).toContainText(/updated successfully/i);
//   });

// });

// /** Client-side validation only — nothing is submitted, nothing to clean up. */
// test.describe('2.2 - Negative Edit Project', () => {

//   test('2.2.1 – Project Name Below Minimum Length', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await expect(editButton(page)).toBeEnabled();
//     await editButton(page).click();

//     await page.locator('input[formcontrolname="projectName"]').fill('ab');
//     await page.locator('textarea[formcontrolname="description"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Project name should have a minimum length of 3.' })
//     ).toBeVisible();
//     await expect(saveButton(page)).toBeDisabled();
//   });

//   test('2.2.2 – Project Name Exceeds Maximum Length', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await expect(editButton(page)).toBeEnabled();
//     await editButton(page).click();

//     await page
//       .locator('input[formcontrolname="projectName"]')
//       .fill('project-name-exceeding-fifty-characters-limit-test1');
//     await page.locator('textarea[formcontrolname="description"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Project name should have a maximum length of 50.' })
//     ).toBeVisible();
//     await expect(saveButton(page)).toBeDisabled();
//   });

//   test('2.2.3 – Project Name Contains Invalid Characters', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await expect(editButton(page)).toBeEnabled();
//     await editButton(page).click();

//     await page.locator('input[formcontrolname="projectName"]').fill('my@project#1');
//     await page.locator('textarea[formcontrolname="description"]').click();

//     await expect(
//       page
//         .locator('.text-danger')
//         .filter({ hasText: 'Project name can only contain alphabets, numbers, and hyphens (-).' })
//     ).toBeVisible();
//     await expect(saveButton(page)).toBeDisabled();
//   });

//   test('2.2.4 – Project Name Empty', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await expect(editButton(page)).toBeEnabled();
//     await editButton(page).click();

//     await page.locator('input[formcontrolname="projectName"]').clear();
//     await page.locator('textarea[formcontrolname="description"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Project name cannot be empty.' })
//     ).toBeVisible();
//     await expect(saveButton(page)).toBeDisabled();
//   });

//   test('2.2.5 – Description Exceeds Maximum Length', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await expect(editButton(page)).toBeEnabled();
//     await editButton(page).click();

//     await page.locator('textarea[formcontrolname="description"]').fill('a'.repeat(201));
//     await page.locator('input[formcontrolname="projectName"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Description should have a maximum length of 200.' })
//     ).toBeVisible();
//     await expect(saveButton(page)).toBeDisabled();
//   });

//   test('2.2.6 – Empty Payload Submission', async ({ page, project }) => {
//     await openProjectPreferences(page, project.id, project.name);
//     await expect(editButton(page)).toBeEnabled();
//     await editButton(page).click();

//     await page.locator('input[formcontrolname="projectName"]').clear();

//     const descInput = page.locator('textarea[formcontrolname="description"]');
//     await descInput.clear();
//     await descInput.click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Project name cannot be empty.' })
//     ).toBeVisible();
//     await expect(saveButton(page)).toBeDisabled();
//   });

// });
