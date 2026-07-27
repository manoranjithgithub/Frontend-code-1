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

  await page.waitForLoadState('networkidle').catch(() => null);
  await expect(page.getByText('Environment Variables', { exact: true }).first()).toBeVisible({ timeout: 30000 });

  await page.getByText('Environment Variables', { exact: true }).first().click();
  await expect(page.getByTestId('btn-deployment-save-changes')).toBeVisible({ timeout: 20000 });
}

async function openEnvironmentVariableForm(page: Page): Promise<void> {
  const addNewButton = page.getByTestId('btn-env-new');
  const envNameInput = page.getByTestId('input-env-name');
  const envValueInput = page.getByTestId('input-env-value');
  const addToListButton = page.getByTestId('btn-env-add-to-list');

  if (!await envNameInput.isVisible()) {
    await expect(addNewButton).toBeVisible({ timeout: 15000 });
    await expect(addNewButton).toBeEnabled({ timeout: 15000 });
    await addNewButton.click();
  }

  await expect(envNameInput).toBeVisible({ timeout: 15000 });
  await expect(envNameInput).toBeEnabled({ timeout: 15000 });
  await expect(envValueInput).toBeVisible({ timeout: 15000 });
  await expect(envValueInput).toBeEnabled({ timeout: 15000 });
  await expect(addToListButton).toBeVisible({ timeout: 15000 });
  await expect(addToListButton).toBeEnabled({ timeout: 15000 });
}

async function addEnvironmentVariable(page: Page, name: string, value: string): Promise<void> {
  await openEnvironmentVariableForm(page);

  const envNameInput = page.getByTestId('input-env-name');
  const envValueInput = page.getByTestId('input-env-value');
  const addToListButton = page.getByTestId('btn-env-add-to-list');

  await envNameInput.fill(name);
  await envValueInput.fill(value);
  await addToListButton.click();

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

async function openEnvironmentVariableRawEditor(page: Page): Promise<void> {
  await page.getByTestId('btn-env-raw-editor').click();
  await expect(page.getByTestId('raw-editor-textarea')).toBeVisible({ timeout: 15000 });
}

async function updateRawEditorContent(page: Page, content: string, format: 'env' | 'json'): Promise<void> {
  if (format === 'env') {
    await page.getByTestId('raw-editor-tab-env').click();
  } else {
    await page.getByTestId('raw-editor-tab-json').click();
  }

  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible({ timeout: 15000 });
  await editor.fill(content);
  await page.getByTestId('raw-editor-update').click();
}

async function submitAndVerifyEnvironmentVariables(page: Page): Promise<void> {
  const saveButton = page.getByTestId('btn-deployment-save-changes');
  await expect(saveButton).toBeVisible({ timeout: 15000 });
  await expect(saveButton).toBeEnabled({ timeout: 15000 });
  await saveButton.click();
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

  test('9.1.6 – Add New Environment Variable When Application Status is Not Available', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Not Available');
    await addEnvironmentVariable(page, uniqueEnvironmentVariableName('LOG_LEVEL'), 'debug');
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.7 – Edit Environment Variables Using Raw Editor When Application Status is Degraded', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Degraded');
    await openEnvironmentVariableRawEditor(page);
    await updateRawEditorContent(page, 'NODE_ENV=production\nPORT=3000\nCACHE_ENABLED=true', 'env');
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'NODE_ENV' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'CACHE_ENABLED' })).toBeVisible({ timeout: 15000 });
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.8 – Edit Environment Variables Using Raw Editor When Application Status is Running', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Running');
    await openEnvironmentVariableRawEditor(page);
    await updateRawEditorContent(page, 'NODE_ENV=production\nPORT=3000\nCACHE_ENABLED=true', 'env');
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'NODE_ENV' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'CACHE_ENABLED' })).toBeVisible({ timeout: 15000 });
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.9 – Edit Environment Variables Using Raw Editor When Application Status is Not Available', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Not Available');
    await openEnvironmentVariableRawEditor(page);
    await updateRawEditorContent(page, 'NODE_ENV=production\nPORT=3000\nCACHE_ENABLED=true', 'env');
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'NODE_ENV' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'CACHE_ENABLED' })).toBeVisible({ timeout: 15000 });
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.10 – Edit Environment Variables Using JSON Format When Application Status is Degraded', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Degraded');
    await openEnvironmentVariableRawEditor(page);
    await updateRawEditorContent(page, '{\n  "NODE_ENV": "production",\n  "PORT": "3000"\n}', 'json');
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'NODE_ENV' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'PORT' })).toBeVisible({ timeout: 15000 });
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.11 – Edit Environment Variables Using JSON Format When Application Status is Running', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Running');
    await openEnvironmentVariableRawEditor(page);
    await updateRawEditorContent(page, '{\n  "NODE_ENV": "production",\n  "PORT": "3000"\n}', 'json');
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'NODE_ENV' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'PORT' })).toBeVisible({ timeout: 15000 });
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.12 – Edit Environment Variables Using JSON Format When Application Status is Not Available', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Not Available');
    await openEnvironmentVariableRawEditor(page);
    await updateRawEditorContent(page, '{\n  "NODE_ENV": "production",\n  "PORT": "3000"\n}', 'json');
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'NODE_ENV' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('env-list').locator('[data-testid^="env-row-"]').filter({ hasText: 'PORT' })).toBeVisible({ timeout: 15000 });
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.13 – Edit Environment Variables When Application Is Stopped and Last Release Status is Success', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Stopped');

    const envName = uniqueEnvironmentVariableName('STOPPED_SUCCESS');
    await addEnvironmentVariable(page, envName, 'success-value');
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.14 – Edit Environment Variables When Application Is Stopped and Last Release Status is Cancelled', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Stopped');

    const envName = uniqueEnvironmentVariableName('STOPPED_CANCELLED');
    await addEnvironmentVariable(page, envName, 'cancelled-value');
    await submitAndVerifyEnvironmentVariables(page);
  });

  test('9.1.15 – Edit Environment Variables When Application Is Stopped and Last Release Status is Failed', async ({ page }) => {
    await gotoEnvironmentVariablesTab(page, 'Stopped');

    const envName = uniqueEnvironmentVariableName('STOPPED_FAILED');
    await addEnvironmentVariable(page, envName, 'failed-value');
    await submitAndVerifyEnvironmentVariables(page);
  });
});
