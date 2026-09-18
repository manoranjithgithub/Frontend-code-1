// import { test, expect } from '../../fixtures';
// import { uniqueName } from '../../helpers/api';

// /**
//  * Runs against the real backend. The session comes from the `setup` project
//  * (auth.setup.ts), so there is no token or policy seeding here.
//  *
//  * Every project these tests create is registered with `trackProject` so it is
//  * deleted afterwards, and names are unique per run — the create form rejects
//  * duplicates, so leftovers from an earlier failed run would otherwise start
//  * failing later runs.
//  */

// const REGION = 'ap-south-1 (Mumbai) - Default';

// async function openCreateProject(page: import('@playwright/test').Page) {
//   await page.goto('/projects/create-project');
//   await expect(page.locator('input[formcontrolname="environmentName"]')).toBeVisible();
// }

// async function fillProjectForm(
//   page: import('@playwright/test').Page,
//   values: { projectName: string; envName: string; description?: string }
// ) {
//   const environmentNameInput = page.locator('input[formcontrolname="environmentName"]');
//   await environmentNameInput.clear();
//   await environmentNameInput.fill(values.envName);

//   await page.locator('input[formcontrolname="projectName"]').fill(values.projectName);
//   await page.locator('input[formcontrolname="projectDesc"]').fill(values.description ?? '');
//   await page.locator('select[formcontrolname="region"]').selectOption(REGION);
// }

// async function submitAndExpectSuccess(
//   page: import('@playwright/test').Page,
//   projectName: string
// ) {
//   await page.locator('button:has-text("Create project")').click();

//   await expect(page.locator('.toast-message')).toContainText(/created successfully/i);
//   await expect(page).toHaveURL(/\/projects$/);
//   await expect(page.locator(`text=${projectName}`).first()).toBeVisible();
// }

// test.describe('1.1 - Positive Create Project', () => {

//   test('1.1.1 – Create Project with Default Environment', async ({ page, trackProject }) => {
//     const projectName = uniqueName('sample-project');
//     trackProject(projectName);

//     await openCreateProject(page);
//     await fillProjectForm(page, { projectName, envName: 'default' });
//     await submitAndExpectSuccess(page, projectName);
//   });

//   test('1.1.2 – Create Project with Custom Environment Name', async ({ page, trackProject }) => {
//     const projectName = uniqueName('custom-env-project');
//     trackProject(projectName);

//     await openCreateProject(page);
//     await fillProjectForm(page, { projectName, envName: 'staging' });
//     await submitAndExpectSuccess(page, projectName);
//   });

//   test('1.1.3 – Create Project with Description', async ({ page, trackProject }) => {
//     const projectName = uniqueName('project-with-desc');
//     trackProject(projectName);

//     await openCreateProject(page);
//     await fillProjectForm(page, {
//       projectName,
//       envName: 'dev',
//       description: 'This project is used for testing application deployment.',
//     });
//     await submitAndExpectSuccess(page, projectName);
//   });

//   test('1.1.4 – Create Project Without Description', async ({ page, trackProject }) => {
//     const projectName = uniqueName('no-desc-project');
//     trackProject(projectName);

//     await openCreateProject(page);
//     await fillProjectForm(page, { projectName, envName: 'dev' });
//     await submitAndExpectSuccess(page, projectName);
//   });

//   test('1.1.5 – Create Project by Selecting a Region', async ({ page, trackProject }) => {
//     const projectName = uniqueName('region-specific-project');
//     trackProject(projectName);

//     await openCreateProject(page);
//     await fillProjectForm(page, {
//       projectName,
//       envName: 'dev',
//       description: 'Project deployed in selected region',
//     });
//     await submitAndExpectSuccess(page, projectName);
//   });

//   test('1.1.6 – Create Project Without Providing Project Name', async ({ page }) => {
//     await openCreateProject(page);

//     const projectNameInput = page.locator('input[formcontrolname="projectName"]');
//     await expect(projectNameInput).toHaveValue('');

//     await projectNameInput.click();
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Project name is required.' })
//     ).toBeVisible();
//   });

// });

// /**
//  * Client-side validation only — these never reach the backend, so they need no
//  * data setup and create nothing to clean up.
//  */
// test.describe('1.2 - Negative Create Project', () => {

//   test('1.2.1 – Project Name Below Minimum Length', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('ab');
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Project name must be at least 3 characters long.' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//   });

//   test('1.2.2 – Project Name Exceeds Maximum Length', async ({ page }) => {
//     await openCreateProject(page);

//     await page
//       .locator('input[formcontrolname="projectName"]')
//       .fill('my-project-name-exceeding-fifty-characters-limit-test');
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Maximun 50 characters only.' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//   });

//   test('1.2.3 – Project Name Contains Invalid Characters', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('my@project#1');
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(
//       page
//         .locator('.text-danger')
//         .filter({ hasText: 'Project name can only contain alphabets, numbers and hyphens' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//   });

//   test('1.2.4 – Environment Name Missing', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('my-project');
//     await page.locator('input[formcontrolname="environmentName"]').clear();
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(page.locator('button:has-text("Create project")')).toBeEnabled();
//   });

//   test('1.2.5 – Environment Name Exceeds Maximum Length', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('my-project');

//     const environmentNameInput = page.locator('input[formcontrolname="environmentName"]');
//     await environmentNameInput.clear();
//     await environmentNameInput.fill('env-name-exceeding-fifty-characters-limit-test-abcdefgh');
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Maximun 50 characters only.' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//   });

//   test('1.2.6 – Region Not Selected (default pre-selected)', async ({ page }) => {
//     await openCreateProject(page);

//     await expect(page.locator('select[formcontrolname="region"]')).toHaveValue(REGION);
//     await page.locator('input[formcontrolname="projectName"]').fill('my-project');

//     await expect(page.locator('button:has-text("Create project")')).toBeEnabled();
//   });

//   test('1.2.7 – Description Exceeds Maximum Length', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('my-project');

//     const projectDescInput = page.locator('input[formcontrolname="projectDesc"]');
//     await projectDescInput.fill('A'.repeat(260));

//     expect((await projectDescInput.inputValue()).length).toBeLessThanOrEqual(250);
//   });

//   test('1.2.8 – Empty Payload Submission', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('');
//     await page.locator('input[formcontrolname="environmentName"]').clear();

//     const projectDescInput = page.locator('input[formcontrolname="projectDesc"]');
//     await projectDescInput.fill('');
//     await projectDescInput.click();

//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//   });

//   test('1.2.9 – Create Project with Only Spaces in Name', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('   ');
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Project name cannot be empty.' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//   });

//   test('1.2.10 – Create Project with at Least One Environment', async ({ page }) => {
//     await openCreateProject(page);

//     await expect(page.locator('.header-text-format', { hasText: 'Environment' })).toBeVisible();
//     await expect(page.locator('input[formcontrolname="environmentName"]')).toHaveValue('default');
//     await expect(page.locator('select[formcontrolname="region"]')).toHaveValue(REGION);
//   });

// });
