import { expect, Page, test } from '@playwright/test';

const loginUsername = 'Testing';
const loginPassword = 'Test@123';

function statusPattern(status: string): RegExp {
  return new RegExp(`\\b${status.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}\\b`, 'i');
}

async function mockApplicationStatus(page: Page, status: string): Promise<void> {
  await page.route('**/statusengine/workloads**', async route => {
    const workloadIds = route.request().url()
      .match(/[?&]workloadIds=([^&]+)/)?.[1]
      ?.split(',')
      .filter(Boolean) ?? [];

    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body: `data: ${JSON.stringify({
        data: workloadIds.map(deploymentId => ({ deploymentId, status }))
      })}\n\n`
    });
  });
}

async function mockEnvironmentVariableSave(page: Page): Promise<void> {
  await page.route('**/deployments/*', async route => {
    if (route.request().method() !== 'PUT') {
      await route.continue();
      return;
    }

    const requestBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'success',
        data: { environment: requestBody.environment || {} }
      })
    });
  });
}

async function gotoEnvironmentVariablesTab(page: Page, applicationStatus: string): Promise<void> {
  test.setTimeout(120000);

  // The application list is real, but each scenario's status and save
  // response are mocked so the test is repeatable and never changes it.
  await mockEnvironmentVariableSave(page);
  await mockApplicationStatus(page, applicationStatus);

  await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });

  // The configured storage state normally authenticates the test. Log in only
  // when that session is absent or has expired.
  if (page.url().includes('/login')) {
    await page.getByTestId('login-username').fill(loginUsername);
    await page.getByTestId('login-password').fill(loginPassword);
    await page.getByTestId('login-submit').click();
  }

  await page.waitForURL('**/projects*', { timeout: 30000 });
  await page.waitForLoadState('networkidle').catch(() => null);

  const project = page.getByTestId('project-card').first();
  await expect(project).toBeVisible({ timeout: 30000 });
  await project.click();

  const environment = page.getByTestId('environment-card').first();
  await expect(environment).toBeVisible({ timeout: 20000 });
  await environment.click();

  const proceedButton = page.getByTestId('proceed-btn');
  await expect(proceedButton).toBeEnabled({ timeout: 20000 });
  await proceedButton.click();

  await page.waitForURL('**/applications*', { timeout: 20000 });
  const applicationTable = page.getByTestId('ag-grid-table');
  await expect(applicationTable).toBeVisible({ timeout: 20000 });

  const applicationRow = applicationTable
    .locator('.ag-row')
    .filter({ hasText: statusPattern(applicationStatus) })
    .first();

  // Application statuses arrive through SSE after the table has rendered.
  await expect(applicationRow).toBeVisible({ timeout: 30000 });
  await applicationRow.locator('.ag-cell[col-id="name"]').click({ force: true });
  await page.waitForURL(/application-details/, { timeout: 20000 });

  await page.getByText('Environment Variables', { exact: true }).first().click();
  await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible({ timeout: 20000 });
}

async function addEnvironmentVariable(page: Page, name: string, value: string): Promise<void> {
  await page.getByTestId('btn-env-new').click();
  await page.getByTestId('input-env-name').fill(name);
  await page.getByTestId('input-env-value').fill(value);
  await page.getByTestId('btn-env-add-to-list').click();

  const variableRow = page
    .getByTestId('env-list')
    .locator('[data-testid^="env-row-"]')
    .filter({ hasText: name });
  await expect(variableRow).toBeVisible({ timeout: 15000 });
}

function uniqueEnvironmentVariableName(prefix: string): string {
  return `${prefix}_E2E_${Date.now()}`;
}

async function ensureEnvironmentVariable(page: Page, name: string, value: string): Promise<void> {
  const variableRow = page
    .getByTestId('env-list')
    .locator('[data-testid^="env-row-"]')
    .filter({ hasText: name });

  if (await variableRow.count() === 0) {
    await addEnvironmentVariable(page, name, value);
  }
}

async function editEnvironmentVariable(page: Page, name: string, newValue: string): Promise<void> {
  const variableRow = page
    .getByTestId('env-list')
    .locator('[data-testid^="env-row-"]')
    .filter({ hasText: name })
    .first();

  await expect(variableRow).toBeVisible({ timeout: 15000 });
  await variableRow.locator('button[data-testid^="env-action-dropdown-btn-"]').click();
  await variableRow.locator('[data-testid^="env-action-edit-"]').click();
  await page.getByTestId('input-env-value').fill(newValue);
  await page.getByTestId('btn-env-add-to-list').click();

  await expect(variableRow).toContainText(newValue, { timeout: 15000 });
}

async function submitAndVerifyEnvironmentVariables(page: Page): Promise<void> {
  await page.getByTestId('btn-deployment-save-changes').click();
  await expect(page.getByText('Environment variables updated successfully').first()).toBeVisible({ timeout: 30000 });

  // Saving returns the user to Releases. The deployment's eventual release
  // status is asynchronous and is outside this environment-variable flow.
  await expect(page).toHaveURL(/tabIndex=0/, { timeout: 20000 });
  await expect(page.locator('app-deployment-releases')).toBeVisible({ timeout: 20000 });
}

test.describe('9.1 - Edit Environment Variables by Application Status', () => {
  test('9.1.1 – Edit Environment Variables When Application Status is Degraded', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Degraded');
    await ensureEnvironmentVariable(page, 'NODE_ENV', 'production');
    await editEnvironmentVariable(page, 'NODE_ENV', 'staging');
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.2 – Edit Environment Variables When Application Status is Running', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Running');
    await ensureEnvironmentVariable(page, 'NODE_ENV', 'production');
    await editEnvironmentVariable(page, 'NODE_ENV', 'staging');
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.3 – Edit Environment Variables When Application Status is Not Available', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Not Available');
    await ensureEnvironmentVariable(page, 'NODE_ENV', 'production');
    await editEnvironmentVariable(page, 'NODE_ENV', 'staging');
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.4 – Add New Environment Variable When Application Status is Degraded', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Degraded');
    await addEnvironmentVariable(page, uniqueEnvironmentVariableName('LOG_LEVEL'), 'debug');
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.5 – Add New Environment Variable When Application Status is Running', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Running');
    await addEnvironmentVariable(page, uniqueEnvironmentVariableName('LOG_LEVEL'), 'debug');
    await submitAndVerifyEnvironmentVariables(page);
  });
});
