// import { test, expect, Page } from '../../fixtures';
// import { createEnvironment, deleteEnvironment, uniqueName } from '../../helpers/api';

// /**
//  * Runs against the real backend. The session comes from the `setup` project
//  * (auth.setup.ts), so there is no token or policy seeding here.
//  *
//  * Each test gets a real environment inside the `project` fixture's project and
//  * drops it afterwards by id, so renaming it mid-test is safe.
//  */

// let environment: { id: string; name: string };

// test.beforeEach(async ({ api, project }) => {
//   environment = await createEnvironment(api, {
//     projectId: project.id,
//     name: uniqueName('ui-automation-env'),
//   });
// });

// test.afterEach(async ({ api }) => {
//   await deleteEnvironment(api, environment.id);
// });

// async function openEnvironmentPreferences(page: Page, projectId: string) {
//   await page.goto(
//     `/projects/environment-preferences?envName=${environment.name}&region=ap-south-1&envId=${environment.id}&projectId=${projectId}`
//   );

//   await expect(page.locator('.field-value', { hasText: environment.name })).toBeVisible();
// }

// function generalEditButton(page: Page) {
//   return page.locator('button.btn-edit', { hasText: 'edit' }).first();
// }

// function saveButton(page: Page) {
//   return page.locator('button.btn-edit', { hasText: 'Save' }).first();
// }

// async function enterGeneralEditMode(page: Page, projectId: string) {
//   await openEnvironmentPreferences(page, projectId);
//   await generalEditButton(page).click();

//   const nameInput = page.locator('input[formcontrolname="name"]');
//   await expect(nameInput).toBeVisible();

//   return nameInput;
// }

// test.describe('2.1 - Positive Edit Environment', () => {

//   test('2.1.1 – Edit Environment Name Successfully', async ({ page, project }) => {
//     const nameInput = await enterGeneralEditMode(page, project.id);
//     await expect(nameInput).toHaveValue(environment.name);

//     await nameInput.clear();
//     await nameInput.fill(uniqueName('pre-production'));

//     await saveButton(page).click();

//     await expect(page.locator('.toast-message')).toContainText(/updated successfully/i);
//   });

//   test('2.1.2 – Update Environment Resource Limits Successfully', async ({ page, project }) => {
//     await openEnvironmentPreferences(page, project.id);

//     await expect(page.locator('button', { hasText: 'Resource limits' })).toBeVisible();

//     const resourceEditBtn = page.locator('button.btn-edit', { hasText: 'edit' }).nth(1);
//     await expect(resourceEditBtn).toBeVisible();
//     // The button is only click-through when the policies the real session
//     // carries grant write on this environment.
//     await expect(resourceEditBtn).not.toHaveClass(/disabled/);
//     await resourceEditBtn.click();

//     // The sliders are bounded by the platform limits the backend returns, and
//     // the form clamps anything below current usage, so the only value that is
//     // always valid is the maximum.
//     for (const id of ['cpuMaxUserLimit', 'memoryMaxUserLimit', 'pvcStorageMaxUserLimit']) {
//       const slider = page.locator(`#${id}`);
//       await expect(slider).toBeVisible();

//       const max = await slider.getAttribute('max');
//       expect(max, `${id} should expose a platform maximum`).toBeTruthy();
//       await slider.fill(max!);
//     }

//     const saveBtn = saveButton(page);
//     await expect(saveBtn).toBeEnabled();
//     await saveBtn.click();

//     await expect(page.locator('.toast-message')).toContainText(/updated successfully/i);
//   });

// });

// test.describe('2.2 - Negative Edit Environment', () => {

//   test('2.2.1 – Edit Environment Name to Empty', async ({ page, project }) => {
//     const nameInput = await enterGeneralEditMode(page, project.id);

//     await nameInput.clear();
//     await expect(nameInput).toHaveValue('');

//     await expect(saveButton(page)).toBeVisible();
//   });

//   test('2.2.2 – Edit Environment Name to Duplicate Name', async ({ page, api, project }) => {
//     // A second real environment in the same project supplies a name that the
//     // backend must reject on rename.
//     const sibling = await createEnvironment(api, {
//       projectId: project.id,
//       name: uniqueName('sibling-env'),
//     });

//     try {
//       const nameInput = await enterGeneralEditMode(page, project.id);

//       await nameInput.clear();
//       await nameInput.fill(sibling.name);

//       await saveButton(page).click();

//       await expect(page.locator('.toast-message')).toContainText(/already exists/i);
//     } finally {
//       await deleteEnvironment(api, sibling.id);
//     }
//   });

//   test('2.2.3 – Edit Environment Name with Invalid Characters', async ({ page, project }) => {
//     const nameInput = await enterGeneralEditMode(page, project.id);

//     await nameInput.clear();
//     await nameInput.fill('prod@env#1');
//     await page.locator('.field-label', { hasText: 'Region' }).click();

//     await expect(nameInput).toHaveValue('prod@env#1');
//     await expect(nameInput).toHaveClass(/ng-invalid/);
//   });

//   test('2.2.4 – Edit Environment Name with Only Special Characters', async ({ page, project }) => {
//     const nameInput = await enterGeneralEditMode(page, project.id);

//     await nameInput.clear();
//     await nameInput.fill('@@@@');
//     await page.locator('.field-label', { hasText: 'Region' }).click();

//     await expect(nameInput).toHaveClass(/ng-invalid/);
//   });

//   test('2.2.5 – Edit Environment Name Less Than Minimum Length', async ({ page, project }) => {
//     const nameInput = await enterGeneralEditMode(page, project.id);

//     await nameInput.clear();
//     await nameInput.fill('ab');
//     await page.locator('.field-label', { hasText: 'Region' }).click();

//     await expect(nameInput).toHaveValue('ab');
//     // The edit form deliberately carries no minimum-length rule, unlike create.
//     await expect(nameInput).toHaveClass(/ng-valid/);
//   });

//   test('2.2.6 – Edit Environment Name Exceeding Maximum Length', async ({ page, project }) => {
//     const nameInput = await enterGeneralEditMode(page, project.id);

//     await nameInput.clear();
//     await nameInput.fill('environment-name-exceeding-fifty-characters-limit-x');
//     await page.locator('.field-label', { hasText: 'Region' }).click();

//     await expect(
//       page.locator('.text-danger', { hasText: 'Maximum 50 characters allowed' })
//     ).toBeVisible();
//     await expect(nameInput).toHaveClass(/ng-invalid/);
//   });

//   test('2.2.7 – Edit Environment Name with Leading and Trailing Spaces', async ({ page, project }) => {
//     const nameInput = await enterGeneralEditMode(page, project.id);

//     await nameInput.clear();
//     await nameInput.fill(' production');
//     await page.locator('.field-label', { hasText: 'Region' }).click();

//     await expect(nameInput).toHaveClass(/ng-invalid/);
//   });

//   test('2.2.8 – Invalid Resource Values', async ({ page, project }) => {
//     await openEnvironmentPreferences(page, project.id);

//     await expect(page.locator('button', { hasText: 'Resource limits' })).toBeVisible();

//     const resourceEditBtn = page.locator('button.btn-edit', { hasText: 'edit' }).nth(1);
//     await expect(resourceEditBtn).toBeVisible();
//     await resourceEditBtn.click();

//     const cpuSlider = page.locator('#cpuMaxUserLimit');
//     await expect(cpuSlider).toBeVisible();

//     // A range input cannot be driven below its min through the UI, so poke the
//     // DOM directly to prove the form never accepts a negative limit.
//     await page.evaluate(() => {
//       const slider = document.querySelector('#cpuMaxUserLimit') as HTMLInputElement | null;
//       if (!slider) return;
//       slider.value = '-5';
//       slider.dispatchEvent(new Event('input', { bubbles: true }));
//       slider.dispatchEvent(new Event('change', { bubbles: true }));
//     });

//     expect(Number(await cpuSlider.inputValue())).toBeGreaterThanOrEqual(0);
//   });

//   // The "Upgrade to Nimbuz Business" prompt is commented out in
//   // view-environment.component.html, and the UI automation account is not on a
//   // non-business plan, so there is nothing real to assert against yet.
//   test.fixme('2.2.9 – Resource Limits Accessed by Non-Business User', async ({ page, project }) => {
//     await openEnvironmentPreferences(page, project.id);

//     await expect(page.locator('a.link', { hasText: 'Upgrade to Nimbuz Business' })).toBeVisible();
//   });

// });
