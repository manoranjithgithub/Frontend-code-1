// import { test, expect, Page } from '../../fixtures';
// import {
//   createEnvironment,
//   createProject,
//   deleteEnvironment,
//   deleteProject,
//   listEnvironments,
//   uniqueName,
// } from '../../helpers/api';

// /**
//  * Runs against the real backend. The session comes from the `setup` project
//  * (auth.setup.ts), so there is no token or policy seeding here.
//  *
//  * Every name is unique per run because the account is shared and both forms
//  * reject duplicates — leftovers from an earlier failed run would otherwise
//  * start failing later runs.
//  */

// const REGION = 'ap-south-1 (Mumbai) - Default';

// /**
//  * Environments created through the UI, registered before the submit click so a
//  * failure in the assertions that follow still leaves nothing behind. The UI
//  * never exposes the id, so teardown resolves the name against the API.
//  */
// const createdEnvironments: { projectId: string; name: string }[] = [];

// test.afterEach(async ({ api }) => {
//   while (createdEnvironments.length > 0) {
//     const { projectId, name } = createdEnvironments.pop()!;

//     try {
//       const environment = (await listEnvironments(api, projectId)).find((env) => env.name === name);
//       if (environment) await deleteEnvironment(api, environment.id);
//     } catch (error) {
//       console.warn(`[cleanup] could not enumerate environments of project ${projectId}:`, error);
//     }
//   }
// });

// async function openCreateProject(page: Page) {
//   await page.goto('/projects/create-project');
//   await expect(page.locator('input[formcontrolname="environmentName"]')).toBeVisible();
// }

// async function fillProjectForm(page: Page, values: { projectName: string; envName: string }) {
//   const environmentNameInput = page.locator('input[formcontrolname="environmentName"]');
//   await environmentNameInput.clear();
//   await environmentNameInput.fill(values.envName);

//   await page.locator('input[formcontrolname="projectName"]').fill(values.projectName);
//   await page.locator('select[formcontrolname="region"]').selectOption(REGION);
// }

// async function submitProjectAndExpectSuccess(page: Page, projectName: string) {
//   await page.locator('button:has-text("Create project")').click();

//   await expect(page.locator('.toast-message')).toContainText(/created successfully/i);
//   await expect(page).toHaveURL(/\/projects$/);
//   await expect(page.locator(`text=${projectName}`).first()).toBeVisible();
// }

// /**
//  * The page preselects whichever project the shell last had open, which depends
//  * on what ran before. Select ours explicitly so the duplicate-name validator is
//  * fed this project's environments and not another's.
//  */
// async function openCreateEnvironment(page: Page, projectId: string) {
//   await page.goto('/projects/create-environment');

//   const projectSelect = page.locator('select[formcontrolname="project"]');
//   await expect(projectSelect.locator(`option[value="${projectId}"]`)).toHaveCount(1);
//   await projectSelect.selectOption(projectId);
// }

// async function fillEnvironmentName(page: Page, envName: string) {
//   const envNameInput = page.locator('input[formcontrolname="name"]');
//   await envNameInput.clear();
//   await envNameInput.fill(envName);
// }

// async function submitEnvironmentAndExpectSuccess(page: Page) {
//   await page.locator('button:has-text("Create Environment")').click();

//   await expect(page.locator('.toast-message')).toContainText(/created successfully/i);
//   await expect(page).toHaveURL(/\/projects$/);
// }

// test.describe('1.1 - Positive Create Environment', () => {

//   test('1.1.1 – Create Environment with Default Environment (Create Project Page)', async ({ page, trackProject }) => {
//     const projectName = uniqueName('env-test-project');
//     trackProject(projectName);

//     await openCreateProject(page);

//     const environmentNameInput = page.locator('input[formcontrolname="environmentName"]');
//     await expect(environmentNameInput).toHaveValue('default');

//     await fillProjectForm(page, { projectName, envName: 'default' });
//     await submitProjectAndExpectSuccess(page, projectName);
//   });

//   test('1.1.2 – Create New Environment from Environment Page (Default Name)', async ({ page, project }) => {
//     // The environment form ships with an empty name, so "default name" here is
//     // about the prefilled region and project, not the name field.
//     const envName = uniqueName('default');

//     await openCreateEnvironment(page, project.id);

//     await expect(page.locator('input[formcontrolname="name"]')).toBeVisible();
//     await expect(page.locator('select[formcontrolname="region"]')).toHaveValue(REGION);

//     await fillEnvironmentName(page, envName);

//     createdEnvironments.push({ projectId: project.id, name: envName });
//     await submitEnvironmentAndExpectSuccess(page);
//   });

//   test('1.1.3 – Create Environment While Creating Project (Edit Default Environment)', async ({ page, trackProject }) => {
//     const projectName = uniqueName('edit-env-project');
//     const customEnvName = 'staging';
//     trackProject(projectName);

//     await openCreateProject(page);

//     const environmentNameInput = page.locator('input[formcontrolname="environmentName"]');
//     await expect(environmentNameInput).toHaveValue('default');

//     await fillProjectForm(page, { projectName, envName: customEnvName });
//     await expect(environmentNameInput).toHaveValue(customEnvName);

//     await submitProjectAndExpectSuccess(page, projectName);
//   });

//   test('1.1.4 – Create New Environment from Environment Page', async ({ page, project }) => {
//     const envName = uniqueName('production');

//     await openCreateEnvironment(page, project.id);
//     await fillEnvironmentName(page, envName);
//     await page.locator('select[formcontrolname="region"]').selectOption(REGION);

//     createdEnvironments.push({ projectId: project.id, name: envName });
//     await submitEnvironmentAndExpectSuccess(page);
//   });

//   test('1.1.5 – Create Environment with Valid Name', async ({ page, project }) => {
//     const envName = uniqueName('dev-env');

//     await openCreateEnvironment(page, project.id);
//     await fillEnvironmentName(page, envName);
//     await page.locator('select[formcontrolname="region"]').selectOption(REGION);

//     const createBtn = page.locator('button:has-text("Create Environment")');
//     await expect(createBtn).toBeEnabled();

//     createdEnvironments.push({ projectId: project.id, name: envName });
//     await submitEnvironmentAndExpectSuccess(page);
//   });

//   test('1.1.6 – Environment Name with Letters, Numbers, and Hyphens', async ({ page, project }) => {
//     const envName = uniqueName('qa-env-01');

//     await openCreateEnvironment(page, project.id);
//     await fillEnvironmentName(page, envName);

//     await page.locator('select[formcontrolname="project"]').click();
//     await expect(page.locator('.text-danger')).not.toBeVisible();

//     const createBtn = page.locator('button:has-text("Create Environment")');
//     await expect(createBtn).toBeEnabled();

//     createdEnvironments.push({ projectId: project.id, name: envName });
//     await submitEnvironmentAndExpectSuccess(page);
//   });

//   test('1.1.7 – Environment Name with Minimum Length', async ({ page, project }) => {
//     // Shortest name the form accepts, still unique enough for a shared account.
//     const envName = Date.now().toString(36).slice(-3);

//     await openCreateEnvironment(page, project.id);
//     await fillEnvironmentName(page, envName);

//     const createBtn = page.locator('button:has-text("Create Environment")');
//     await expect(createBtn).toBeEnabled();

//     createdEnvironments.push({ projectId: project.id, name: envName });
//     await submitEnvironmentAndExpectSuccess(page);
//   });

//   test('1.1.8 – Environment Name with Maximum Length', async ({ page, project }) => {
//     const suffix = uniqueName('x');
//     const envName = `${'a'.repeat(50 - suffix.length)}${suffix}`;

//     await openCreateEnvironment(page, project.id);
//     await fillEnvironmentName(page, envName);

//     const createBtn = page.locator('button:has-text("Create Environment")');
//     await expect(createBtn).toBeEnabled();

//     createdEnvironments.push({ projectId: project.id, name: envName });
//     await submitEnvironmentAndExpectSuccess(page);
//   });

//   test('1.2.9 – Same Environment Name in Different Project', async ({ page, api, project }) => {
//     const envName = uniqueName('shared-env');

//     // A second real project already using the name is what makes this test
//     // meaningful: it proves uniqueness is scoped per project, not per account.
//     const otherProject = await createProject(api);

//     try {
//       await createEnvironment(api, { projectId: otherProject.id, name: envName });

//       await openCreateEnvironment(page, project.id);
//       await fillEnvironmentName(page, envName);
//       await page.locator('select[formcontrolname="region"]').selectOption(REGION);

//       const createBtn = page.locator('button:has-text("Create Environment")');
//       await expect(createBtn).toBeEnabled();

//       createdEnvironments.push({ projectId: project.id, name: envName });
//       await submitEnvironmentAndExpectSuccess(page);
//     } finally {
//       await deleteProject(api, otherProject.id);
//     }
//   });

//   test('1.1.10 – Create Environment with Default Region (Create Project Page)', async ({ page, trackProject }) => {
//     const projectName = uniqueName('default-region-project');
//     trackProject(projectName);

//     await openCreateProject(page);

//     await expect(page.locator('select[formcontrolname="region"]')).toHaveValue(REGION);
//     await expect(page.locator('input[formcontrolname="environmentName"]')).toHaveValue('default');

//     await page.locator('input[formcontrolname="projectName"]').fill(projectName);
//     await submitProjectAndExpectSuccess(page, projectName);
//   });

//   test('1.1.11 – Create Environment with User-Selected Region (Create Project Page)', async ({ page, trackProject }) => {
//     const projectName = uniqueName('selected-region-project');
//     trackProject(projectName);

//     await openCreateProject(page);
//     await fillProjectForm(page, { projectName, envName: 'default' });

//     await expect(page.locator('select[formcontrolname="region"]')).toHaveValue(REGION);

//     await submitProjectAndExpectSuccess(page, projectName);
//   });

//   test('1.1.12 – Create Environment with Default Region (Create Environment Page)', async ({ page, project }) => {
//     const envName = uniqueName('staging');

//     await openCreateEnvironment(page, project.id);
//     await expect(page.locator('select[formcontrolname="region"]')).toHaveValue(REGION);

//     await fillEnvironmentName(page, envName);

//     createdEnvironments.push({ projectId: project.id, name: envName });
//     await submitEnvironmentAndExpectSuccess(page);
//   });

//   test('1.1.13 – Create Environment with User-Selected Region (Create Environment Page)', async ({ page, project }) => {
//     const envName = uniqueName('region-env');

//     await openCreateEnvironment(page, project.id);
//     await fillEnvironmentName(page, envName);

//     const regionSelect = page.locator('select[formcontrolname="region"]');
//     await regionSelect.selectOption(REGION);
//     await expect(regionSelect).toHaveValue(REGION);

//     createdEnvironments.push({ projectId: project.id, name: envName });
//     await submitEnvironmentAndExpectSuccess(page);
//   });

// });

// test.describe('1.2 - Negative Create Environment', () => {

//   /**
//    * Client-side validation only — nothing is submitted, so these need no data
//    * setup and create nothing to clean up. The one exception is 1.2.3, which
//    * needs a real environment for the duplicate-name check to fire.
//    */

//   test('1.2.1 – Environment Name Empty (Create Project Page)', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('test-project-neg');
//     await page.locator('input[formcontrolname="environmentName"]').clear();
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(page.locator('button:has-text("Create project")')).toBeEnabled();
//   });

//   test('1.2.2 – Environment Name with Invalid Characters (Create Project Page) – env@prod', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('test-project');

//     const environmentNameInput = page.locator('input[formcontrolname="environmentName"]');
//     await environmentNameInput.clear();
//     await environmentNameInput.fill('env@prod');
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Environment name is invalid' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//   });

//   test('1.2.2b – Environment Name with Invalid Characters (Create Project Page) – my env (space)', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('test-project');

//     const environmentNameInput = page.locator('input[formcontrolname="environmentName"]');
//     await environmentNameInput.clear();
//     await environmentNameInput.fill('my env');
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Environment name is invalid' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//   });

//   test('1.2.2c – Environment Name with Invalid Characters (Create Project Page) – env#1', async ({ page }) => {
//     await openCreateProject(page);

//     await page.locator('input[formcontrolname="projectName"]').fill('test-project');

//     const environmentNameInput = page.locator('input[formcontrolname="environmentName"]');
//     await environmentNameInput.clear();
//     await environmentNameInput.fill('env#1');
//     await page.locator('input[formcontrolname="projectDesc"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Environment name is invalid' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create project")')).toBeDisabled();
//   });

//   test('1.2.3 – Duplicate Environment Name for Same Project', async ({ page, api, project }) => {
//     const existingEnvName = uniqueName('existing-env');
//     const existing = await createEnvironment(api, { projectId: project.id, name: existingEnvName });

//     try {
//       await openCreateEnvironment(page, project.id);
//       await fillEnvironmentName(page, existingEnvName);
//       await page.locator('select[formcontrolname="region"]').click();

//       await expect(
//         page.locator('.text-danger').filter({ hasText: 'Name already exists. Please choose a different name.' })
//       ).toBeVisible();
//       await expect(page.locator('button:has-text("Create Environment")')).toBeDisabled();
//     } finally {
//       await deleteEnvironment(api, existing.id);
//     }
//   });

//   test('1.2.4 – Region Not Selected (Create Project Page – always pre-selected)', async ({ page }) => {
//     await openCreateProject(page);

//     await expect(page.locator('select[formcontrolname="region"]')).toHaveValue(REGION);
//     await page.locator('input[formcontrolname="projectName"]').fill('test-project');

//     await expect(page.locator('button:has-text("Create project")')).toBeEnabled();
//   });

//   test('1.2.5 – Environment Name Is Empty (Create Environment Page)', async ({ page }) => {
//     await page.goto('/projects/create-environment');

//     await page.locator('input[formcontrolname="name"]').clear();
//     await page.locator('select[formcontrolname="region"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'This is a required field' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create Environment")')).toBeDisabled();
//   });

//   test('1.2.6 – Environment Name Less Than 3 Characters', async ({ page }) => {
//     await page.goto('/projects/create-environment');

//     await fillEnvironmentName(page, 'de');
//     await page.locator('select[formcontrolname="region"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Project name must be at least 3 characters long.' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create Environment")')).toBeDisabled();
//   });

//   test('1.2.7 – Environment Name Exceeds Maximum Length', async ({ page }) => {
//     await page.goto('/projects/create-environment');

//     await fillEnvironmentName(page, 'environment-name-exceeding-maximum-length-limit-allowed');
//     await page.locator('select[formcontrolname="region"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Maximun 40 characters only.' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create Environment")')).toBeDisabled();
//   });

//   test('1.2.8 – Environment Name Contains Special Characters', async ({ page }) => {
//     await page.goto('/projects/create-environment');

//     await fillEnvironmentName(page, 'dev_env@123');
//     await page.locator('select[formcontrolname="region"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Environment name is invalid' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create Environment")')).toBeDisabled();
//   });

//   test('1.2.9 – Environment Name Contains Spaces', async ({ page }) => {
//     await page.goto('/projects/create-environment');

//     await fillEnvironmentName(page, 'dev env');
//     await page.locator('select[formcontrolname="region"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'Environment name is invalid' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create Environment")')).toBeDisabled();
//   });

//   test('1.2.10 – Environment Name Provided as Empty String', async ({ page }) => {
//     await page.goto('/projects/create-environment');

//     await fillEnvironmentName(page, '');
//     await page.locator('select[formcontrolname="region"]').click();

//     await expect(
//       page.locator('.text-danger').filter({ hasText: 'This is a required field' })
//     ).toBeVisible();
//     await expect(page.locator('button:has-text("Create Environment")')).toBeDisabled();
//   });

// });
