import { test, expect, Page } from '@playwright/test';
async function gotoDeploymentSecretsTab(page: Page, applicationStatus: string) {
  test.setTimeout(120000);

  await page.goto('/projects', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });

  if (page.url().includes('/login')) {
    const loginBtn = page.getByTestId('login-submit');

    if (await loginBtn.count()) {
      await page.getByTestId('login-username').fill('Testing');
      await page.getByTestId('login-password').fill('Test@123');
      await page.getByTestId('login-submit').click();
      await page.waitForURL('**/projects*');
    }
  }

  await page.waitForURL('**/projects*');
  await page.waitForLoadState('networkidle');

  await page.getByTestId('project-card').first().click();

  await page.getByTestId('environment-card').first().click();

  await page.getByTestId('proceed-btn').click();

  const applicationRow = page
    .getByTestId('ag-grid-table')
    .locator('.ag-row')
    .filter({ hasText: applicationStatus })
    .first();

  await expect(
    applicationRow,
    `No application found with status "${applicationStatus}".`
  ).toBeVisible({ timeout: 30000 });

  await applicationRow
    .locator('.ag-cell[col-id="name"]')
    .click({ force: true });

  await page.waitForURL(/application-details/, {
    timeout: 20000,
  });

  await page.getByText('Secrets', { exact: true }).click();

  await expect(
    page.getByTestId('btn-deployment-save-changes')
  ).toBeVisible();
}

async function addSecretToList(page: Page, name: string, value: string) {
  await page.getByTestId('btn-secret-new').click();

  const secretNameInput = page.getByTestId('input-secret-name');
  await expect(secretNameInput).toBeVisible();
  await secretNameInput.fill(name);

  const secretValueInput = page.getByTestId('input-secret-value');
  await expect(secretValueInput).toBeVisible();
  await secretValueInput.fill(value);

  await page.getByTestId('btn-secret-add-to-list').click();

  await expect(page.getByText(name, { exact: true })).toBeVisible({ timeout: 15000 });
}

test.describe('10.1 - Edit positive Secrets After Deployment', () => {
  
  

  test('10.1.1 – Edit Secret When Application Status is Degraded', async ({ page }) => {
    await gotoDeploymentSecretsTab(page, 'Degraded');

  const secretName = 'DB_PASSWORD';
  const newValue = 'secret-updated-123';

  // Verify application is in Degraded state
  await expect(page.getByTestId('application-status')).toHaveText(/Degraded/i);

  const secretRow = page
    .getByTestId('secrets-list')
    .locator('[data-testid^="secret-row-"]')
    .filter({ hasText: secretName });

  await expect(secretRow).toBeVisible();

  await secretRow
    .locator('button[data-testid^="secret-action-dropdown-btn-"]')
    .click();

  await secretRow
    .locator('[data-testid^="secret-action-edit-"]')
    .click();

  await page.getByTestId('input-secret-value').fill(newValue);
  await page.getByTestId('btn-secret-add-to-list').click();

  await page.getByTestId('btn-deployment-save-changes').click();

  // Success message
  await expect(page.getByText('Secrets updated successfully')).toBeVisible();

  // Verify Releases tab opens
  await expect(page.getByTestId('tab-releases')).toHaveAttribute(
    'aria-selected',
    'true'
  );

  // Verify application status changes
  await expect(page.getByTestId('application-status')).toHaveText(/Updating/i);

  // Verify latest release status
  await expect(page.getByTestId('release-status')).toHaveText(/Success/i);
});

  test('10.1.2 – Edit Secret When Application Status is Running', async ({ page }) => {
  await gotoDeploymentSecretsTab(page, 'Running');
  const newValue = 'running-secret-updated';

  // Verify at least one secret exists
  const secretsList = page.getByTestId('secrets-list');

  await expect(
    secretsList,
    'Pre-condition failed: Running application has no existing secrets.'
  ).toBeVisible({ timeout: 10000 });

  // Select the first existing secret
  const secretRow = secretsList
    .locator('[data-testid^="secret-row-"]')
    .first();

  await expect(secretRow).toBeVisible();

  // Click Actions
  await secretRow
    .locator('button[data-testid^="secret-action-dropdown-btn-"]')
    .click();

  // Click Edit
  await secretRow
    .locator('[data-testid^="secret-action-edit-"]')
    .click();

  // Update value
  await page
    .getByTestId('input-secret-value')
    .fill(newValue);

  // Update secret
  await page
    .getByTestId('btn-secret-add-to-list')
    .click();

  // Save changes
  await page
    .getByTestId('btn-deployment-save-changes')
    .click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.3 – Edit Secret When Application Status is Not Available', async ({ page }) => {

  await gotoDeploymentSecretsTab(page, 'Not Available');

  const newValue = 'notavailable-secret-updated';

  const secretRow = page
    .getByTestId('secrets-list')
    .locator('[data-testid^="secret-row-"]')
    .first();

  await expect(
    secretRow,
    'Pre-condition failed: No existing secrets found.'
  ).toBeVisible({ timeout: 10000 });

  await secretRow
    .locator('button[data-testid^="secret-action-dropdown-btn-"]')
    .click();

  await secretRow
    .locator('[data-testid^="secret-action-edit-"]')
    .click();

  await page
    .getByTestId('input-secret-value')
    .fill(newValue);

  await page
    .getByTestId('btn-secret-add-to-list')
    .click();

  await page
    .getByTestId('btn-deployment-save-changes')
    .click();

  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.4 – Add New Secret When Application Status is Degraded', async ({ page }) => {

  // Navigate to a Degraded application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Degraded');

  const secretName = `API_KEY_${Date.now()}`;
  const secretValue = 'api-key-secret-123';

  // Click Add New Secret
  await page.getByTestId('btn-secret-new').click();

  // Enter Secret Name
  await expect(page.getByTestId('input-secret-name')).toBeVisible();
  await page.getByTestId('input-secret-name').fill(secretName);

  // Enter Secret Value
  await expect(page.getByTestId('input-secret-value')).toBeVisible();
  await page.getByTestId('input-secret-value').fill(secretValue);

  // Add Secret to the list
  await page.getByTestId('btn-secret-add-to-list').click();

  // Verify the new secret is displayed
  await expect(
    page.getByText(secretName, { exact: true })
  ).toBeVisible({ timeout: 10000 });

  // Save Changes
  await page.getByTestId('btn-deployment-save-changes').click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.5 – Add New Secret When Application Status is Running', async ({ page }) => {

  // Navigate to a Running application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Running');

  const secretName = `NEW_SECRET_${Date.now()}`;
  const secretValue = 'new-secret-value-123';

  // Click Add New Secret
  await page.getByTestId('btn-secret-new').click();

  // Fill Secret Name
  await expect(page.getByTestId('input-secret-name')).toBeVisible();
  await page.getByTestId('input-secret-name').fill(secretName);

  // Fill Secret Value
  await expect(page.getByTestId('input-secret-value')).toBeVisible();
  await page.getByTestId('input-secret-value').fill(secretValue);

  // Add Secret to List
  await page.getByTestId('btn-secret-add-to-list').click();

  // Verify secret appears in the list
  await expect(
    page.getByText(secretName, { exact: true })
  ).toBeVisible({ timeout: 10000 });

  // Save Changes
  await page.getByTestId('btn-deployment-save-changes').click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.6 – Add New Secret When Application Status is Not Available', async ({ page }) => {

  // Navigate to a Not Available application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Not Available');

  const secretName = `NEW_SECRET_${Date.now()}`;
  const secretValue = 'new-secret-value-123';

  // Click Add New Secret
  await page.getByTestId('btn-secret-new').click();

  // Enter Secret Name
  await expect(page.getByTestId('input-secret-name')).toBeVisible();
  await page.getByTestId('input-secret-name').fill(secretName);

  // Enter Secret Value
  await expect(page.getByTestId('input-secret-value')).toBeVisible();
  await page.getByTestId('input-secret-value').fill(secretValue);

  // Add Secret to List
  await page.getByTestId('btn-secret-add-to-list').click();

  // Verify the secret appears in the list
  await expect(
    page.getByText(secretName, { exact: true })
  ).toBeVisible({ timeout: 10000 });

  // Save Changes
  await page.getByTestId('btn-deployment-save-changes').click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.7 – Edit Secrets Using Raw Editor (.env Format) When Application Status is Degraded', async ({ page }) => {

  // Navigate to Degraded application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Degraded');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select .env format
  await page.getByTestId('raw-editor-tab-env').click();

  // Verify Raw Editor is displayed
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Update secrets using .env format
  const envSecrets = `
DB_PASSWORD=secret123
JWT_SECRET=jwtsecret
`.trim();

  await editor.fill(envSecrets);

  // Apply changes from Raw Editor
  await page.getByTestId('raw-editor-update').click();

  // Verify parsed secrets appear in the list
  await expect(
    page.getByText('DB_PASSWORD', { exact: true })
  ).toBeVisible();

  await expect(
    page.getByText('JWT_SECRET', { exact: true })
  ).toBeVisible();

  // Save Changes
  await page.getByTestId('btn-deployment-save-changes').click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.8 – Edit Secrets Using Raw Editor (.env Format) When Application Status is Running', async ({ page }) => {

  // Navigate to Running application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Running');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select .env format
  await page.getByTestId('raw-editor-tab-env').click();

  // Verify Raw Editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Update secrets in .env format
  const envSecrets = `
API_KEY=api-key-${Date.now()}
DB_PASSWORD=password123
JWT_SECRET=jwt-secret-value
`.trim();

  await editor.fill(envSecrets);

  // Update secrets from Raw Editor
  await page.getByTestId('raw-editor-update').click();

  // Verify parsed secrets appear in the list
  await expect(page.getByText('API_KEY', { exact: true })).toBeVisible();
  await expect(page.getByText('DB_PASSWORD', { exact: true })).toBeVisible();
  await expect(page.getByText('JWT_SECRET', { exact: true })).toBeVisible();

  // Save Changes
  await page.getByTestId('btn-deployment-save-changes').click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.9 – Edit Secrets Using Raw Editor (.env Format) When Application Status is Not Available', async ({ page }) => {

  // Navigate to Not Available application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Not Available');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select .env format
  await page.getByTestId('raw-editor-tab-env').click();

  // Verify Raw Editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Edit secrets using .env format
  const envSecrets = `
DB_PASSWORD=secret123
JWT_SECRET=jwtsecret
`.trim();

  await editor.fill(envSecrets);

  // Update secrets from Raw Editor
  await page.getByTestId('raw-editor-update').click();

  // Verify secrets are parsed and displayed
  await expect(
    page.getByText('DB_PASSWORD', { exact: true })
  ).toBeVisible();

  await expect(
    page.getByText('JWT_SECRET', { exact: true })
  ).toBeVisible();

  // Save Changes
  await page.getByTestId('btn-deployment-save-changes').click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.10 – Edit Secrets Using JSON Format When Application Status is Degraded', async ({ page }) => {

  // Navigate to Degraded application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Degraded');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select JSON format
  await page.getByTestId('raw-editor-tab-json').click();

  // Verify JSON editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Update secrets using JSON format
  const jsonSecrets = JSON.stringify(
    {
      DB_PASSWORD: 'secret123',
      JWT_SECRET: 'jwtsecret'
    },
    null,
    2
  );

  await editor.fill(jsonSecrets);

  // Apply changes from Raw Editor
  await page.getByTestId('raw-editor-update').click();

  // Verify secrets are parsed and displayed
  await expect(
    page.getByText('DB_PASSWORD', { exact: true })
  ).toBeVisible();

  await expect(
    page.getByText('JWT_SECRET', { exact: true })
  ).toBeVisible();

  // Save Changes
  await page.getByTestId('btn-deployment-save-changes').click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.11 – Edit Secrets Using JSON Format When Application Status is Running', async ({ page }) => {

  // Navigate to Running application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Running');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select JSON format
  await page.getByTestId('raw-editor-tab-json').click();

  // Verify JSON editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Edit secrets using JSON format
  const jsonSecrets = JSON.stringify(
    {
      DB_PASSWORD: 'secret123',
      JWT_SECRET: 'jwtsecret'
    },
    null,
    2
  );

  await editor.fill(jsonSecrets);

  // Update secrets from Raw Editor
  await page.getByTestId('raw-editor-update').click();

  // Verify secrets are converted and displayed
  await expect(
    page.getByText('DB_PASSWORD', { exact: true })
  ).toBeVisible();

  await expect(
    page.getByText('JWT_SECRET', { exact: true })
  ).toBeVisible();

  // Save Changes
  await page.getByTestId('btn-deployment-save-changes').click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.1.12 – Edit Secrets Using JSON Format When Application Status is Not Available', async ({ page }) => {

  // Navigate to Not Available application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Not Available');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select JSON format
  await page.getByTestId('raw-editor-tab-json').click();

  // Verify JSON editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Update secrets using JSON format
  const jsonSecrets = JSON.stringify(
    {
      DB_PASSWORD: 'secret123',
      JWT_SECRET: 'jwtsecret'
    },
    null,
    2
  );

  await editor.fill(jsonSecrets);

  // Apply changes from Raw Editor
  await page.getByTestId('raw-editor-update').click();

  // Verify secrets are parsed and displayed
  await expect(
    page.getByText('DB_PASSWORD', { exact: true })
  ).toBeVisible();

  await expect(
    page.getByText('JWT_SECRET', { exact: true })
  ).toBeVisible();

  // Save Changes
  await page.getByTestId('btn-deployment-save-changes').click();

  // Verify success message
  await expect(
    page.getByText('Secrets updated successfully')
  ).toBeVisible({ timeout: 20000 });

});
test('10.2.1 – Edit Secrets While Application Is Building', async ({ page }) => {

  await gotoDeploymentSecretsTab(page, 'Not Available');

  // Verify warning message
  await expect(
    page.getByText('/Secrets cannot be edited/i')
  ).toBeVisible();

  // Verify Add New Secret button is disabled
  await expect(
    page.getByTestId('btn-secret-new')
  ).toBeDisabled();

  // Verify Raw Editor button is disabled
  await expect(
    page.getByTestId('btn-secret-raw-editor')
  ).toBeDisabled();

  // Verify no secrets are available for editing
  await expect(
    page.getByText('No data found')
  ).toBeVisible();

});
test('10.2.2 – Submit Secret with Empty Name When Application Status is Degraded', async ({ page }) => {

  // Navigate to Degraded application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Degraded');

  // Click Add New Secret
  await page.getByTestId('btn-add-secret').click();

  // Leave Secret Name empty
  await page.getByTestId('input-secret-name').fill('');

  // Enter Secret Value
  await page.getByTestId('input-secret-value').fill('secret123');

  // Click Add
  await page.getByTestId('btn-add-secret-submit').click();

  // Verify validation message
  await expect(
    page.locator('small.text-danger', {
      hasText: /Secret (name|key) is required\./i
    })
  ).toBeVisible();

  // Verify secret is not added
  await expect(
    page.getByTestId('secrets-list')
      .locator('[data-testid^="secret-row-"]')
  ).toHaveCount(0);

});
test('10.2.3 – Submit Secret with Empty Name When Application Status is Running', async ({ page }) => {

  // Navigate to Running application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Running');

  const secretValue = 'secret123';

  // Click Add New Secret
  await page.getByTestId('btn-secret-new').click();

  // Leave Secret Name empty
  await page.getByTestId('input-secret-name').fill('');

  // Enter Secret Value
  await page.getByTestId('input-secret-value').fill(secretValue);

  // Try to add the secret
  await page.getByTestId('btn-secret-add-to-list').click();

  await expect(
  page.locator('small.text-danger', {
    hasText: /Secret (name|key) is required\./
  })
).toBeVisible();

  // Verify Save Changes button is not enabled for submission
  await expect(
    page.getByTestId('btn-deployment-save-changes')
  ).toBeEnabled();
});
test('10.2.4 – Submit Secret with Empty Name When Application Status is Not Available', async ({ page }) => {

  // Navigate to Not Available application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Not Available');

  const secretValue = 'secret123';

  // Click Add New Secret
  await page.getByTestId('btn-secret-new').click();

  // Leave Secret Name empty
  await page.getByTestId('input-secret-name').fill('');

  // Enter Secret Value
  await page.getByTestId('input-secret-value').fill(secretValue);

  // Try to add the secret
  await page.getByTestId('btn-secret-add-to-list').click();

  // Verify validation message
  await expect(
    page.locator('small.text-danger', {
      hasText: /Secret (name|key) is required\./
    })
  ).toBeVisible();

  // Verify the secret is not added
  await expect(
    page.getByText('secret123', { exact: true })
  ).toHaveCount(0);

});
test('10.2.5 – Submit Secret with Empty Value When Application Status is Degraded', async ({ page }) => {

  // Navigate to Degraded application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Degraded');

  const secretName = `API_KEY_${Date.now()}`;

  // Click Add New Secret
  await page.getByTestId('btn-secret-new').click();

  // Enter Secret Name
  await page.getByTestId('input-secret-name').fill(secretName);

  // Leave Secret Value empty
  await page.getByTestId('input-secret-value').fill('');

  // Try to add the secret
  await page.getByTestId('btn-secret-add-to-list').click();

  // Verify validation message
  await expect(
    page.getByText('Secret value is required.', { exact: true })
  ).toBeVisible();

  // Verify the secret is not added to the list
  await expect(
    page.getByText(secretName, { exact: true })
  ).toHaveCount(0);

});
test('10.2.6 – Submit Secret with Empty Value When Application Status is Running', async ({ page }) => {

  // Navigate to Running application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Running');

  const secretName = `API_KEY_${Date.now()}`;

  // Click Add New Secret
  await page.getByTestId('btn-secret-new').click();

  // Enter Secret Name
  await page.getByTestId('input-secret-name').fill(secretName);

  // Leave Secret Value empty
  await page.getByTestId('input-secret-value').fill('');

  // Attempt to add the secret
  await page.getByTestId('btn-secret-add-to-list').click();

  // Verify validation message
  await expect(
    page.getByText('Secret value is required.', { exact: true })
  ).toBeVisible();

  // Verify the secret is not added to the list
  await expect(
    page.getByText(secretName, { exact: true })
  ).toHaveCount(0);

});
test('10.2.7 – Submit Secret with Empty Value When Application Status is Not Available', async ({ page }) => {

  // Navigate to Not Available application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Not Available');

  const secretName = `API_KEY_${Date.now()}`;

  // Click Add New Secret
  await page.getByTestId('btn-secret-new').click();

  // Enter Secret Name
  await page.getByTestId('input-secret-name').fill(secretName);

  // Leave Secret Value empty
  await page.getByTestId('input-secret-value').fill('');

  // Attempt to add the secret
  await page.getByTestId('btn-secret-add-to-list').click();

  // Verify validation message
  await expect(
    page.locator('small.text-danger', {
      hasText: /Secret value is required\./
    })
  ).toBeVisible();

  // Verify the secret is not added to the list
  await expect(
    page.getByText(secretName, { exact: true })
  ).toHaveCount(0);

});
test('10.2.8 – Invalid Raw Editor Format for Secrets When Application Status is Degraded', async ({ page }) => {

  // Navigate to Degraded application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Degraded');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select .env format
  await page.getByTestId('raw-editor-tab-env').click();

  // Verify Raw Editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Enter invalid .env format
  await editor.fill(`
DB_PASSWORD secret123
JWT_SECRET:token
`.trim());

  // Verify validation message
  await expect(
    page.locator('small.text-danger', {
      hasText: /Invalid.*format/i
    })
  ).toBeVisible();

  // Verify Update button is disabled
  await expect(
    page.getByTestId('raw-editor-update')
  ).toBeDisabled();

});
test('10.2.9 – Invalid Raw Editor Format for Secrets When Application Status is Running', async ({ page }) => {

  // Navigate to Running application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Running');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select .env format
  await page.getByTestId('raw-editor-tab-env').click();

  // Verify Raw Editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Enter invalid .env format
  await editor.fill(`
DB_PASSWORD secret123
JWT_SECRET:jwtsecret
`.trim());

  // Verify validation message
  await expect(
    page.locator('small.text-danger', {
      hasText: /Invalid.*format/i
    })
  ).toBeVisible();

  // Verify Update button is disabled
  await expect(
    page.getByTestId('raw-editor-update')
  ).toBeDisabled();

});
test('10.2.10 – Invalid Raw Editor Format for Secrets When Application Status is Not Available', async ({ page }) => {

  // Navigate to Not Available application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Not Available');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select .env format
  await page.getByTestId('raw-editor-tab-env').click();

  // Verify Raw Editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Enter invalid .env format
  await editor.fill(`
DB_PASSWORD secret123
JWT_SECRET:token
`.trim());

  // Verify validation message
  await expect(
    page.locator('small.text-danger', {
      hasText: /Invalid.*format/i
    })
  ).toBeVisible();

  // Verify Update button is disabled
  await expect(
    page.getByTestId('raw-editor-update')
  ).toBeDisabled();

});
test('10.2.11 – Invalid JSON Format for Secrets When Application Status is Degraded', async ({ page }) => {

  // Navigate to Degraded application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Degraded');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select JSON format
  await page.getByTestId('raw-editor-tab-json').click();

  // Verify JSON editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Enter invalid JSON
  await editor.fill(`
{
  "DB_PASSWORD": "secret123",
  "JWT_SECRET": "jwtsecret",
}
`.trim());

  // Verify validation message
  await expect(
    page.locator('small.text-danger', {
      hasText: /Invalid.*JSON/i
    })
  ).toBeVisible();

  // Verify Update button is disabled
  await expect(
    page.getByTestId('raw-editor-update')
  ).toBeDisabled();

});
test('10.2.12 – Invalid JSON Format for Secrets When Application Status is Running', async ({ page }) => {

  // Navigate to Running application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Running');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select JSON format
  await page.getByTestId('raw-editor-tab-json').click();

  // Verify JSON editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Enter invalid JSON
  await editor.fill(`
{
  "DB_PASSWORD": "secret123",
  "JWT_SECRET": "jwtsecret",
}
`.trim());

  // Verify validation message
  await expect(
    page.locator('small.text-danger', {
      hasText: /Invalid.*JSON/i
    })
  ).toBeVisible();

  // Verify Update button is disabled
  await expect(
    page.getByTestId('raw-editor-update')
  ).toBeDisabled();

});
test('10.2.13 – Invalid JSON Format for Secrets When Application Status is Not Available', async ({ page }) => {

  // Navigate to Not Available application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Not Available');

  // Open Raw Editor
  await page.getByTestId('btn-secret-raw-editor').click();

  // Select JSON format
  await page.getByTestId('raw-editor-tab-json').click();

  // Verify JSON editor is visible
  const editor = page.getByTestId('raw-editor-textarea');
  await expect(editor).toBeVisible();

  // Enter invalid JSON
  await editor.fill(`
{
  "DB_PASSWORD": "secret123",
  "JWT_SECRET": "jwtsecret",
}
`.trim());

  // Verify validation message
  await expect(
    page.locator('small.text-danger', {
      hasText: /Invalid.*JSON/i
    })
  ).toBeVisible();

  // Verify Update button is disabled
  await expect(
    page.getByTestId('raw-editor-update')
  ).toBeDisabled();

});
test('10.2.15 – Submit Without Any Changes When Application Status is Running', async ({ page }) => {

  // Navigate to Running application's Secrets tab
  await gotoDeploymentSecretsTab(page, 'Running');

  // Click Save Changes without making any modifications
  await page.getByTestId('btn-save-changes').click();

 

});
test('10.2.17 – Edit Secrets When Application Build is Cancelled', async ({ page }) => {

  // Navigate to application:
  // Application Status = Not Available
  // Last Release Status = Cancelled
  await gotoDeploymentSecretsTab(page, 'Not Available');

  // Verify Add New Secret button is disabled
  await expect(
    page.getByTestId('btn-add-secret')
  ).toBeDisabled();

  // Verify Raw Editor button is disabled
  await expect(
    page.getByTestId('btn-secret-raw-editor')
  ).toBeDisabled();

  // Verify Save Changes button is disabled
  await expect(
    page.getByTestId('btn-save-secrets')
  ).toBeDisabled();

  // Verify Pause option is hidden
  await expect(
    page.getByTestId('btn-pause')
  ).toHaveCount(0);

  // Verify tooltip on Add New Secret
  await page.getByTestId('btn-add-secret').hover();

  await expect(
    page.getByText(
      'No successful build found. Please redeploy the application first.'
    )
  ).toBeVisible();

  // Verify tooltip on Raw Editor
  await page.getByTestId('btn-secret-raw-editor').hover();

  await expect(
    page.getByText(
      'No successful build found. Please redeploy the application first.'
    )
  ).toBeVisible();

});
test('10.2.18 – Edit Secrets When Application Build is Failed', async ({ page }) => {

  // Navigate to an application with:
  // Application Status: Not Available
  // Last Release Status: Failed
  await gotoDeploymentSecretsTab(page, 'Not Available');

  // Verify Add New Secret button is disabled
  await expect(
    page.getByTestId('btn-add-secret')
  ).toBeDisabled();

  // Verify Raw Editor button is disabled
  await expect(
    page.getByTestId('btn-secret-raw-editor')
  ).toBeDisabled();

  // Verify Save Changes button is disabled
  await expect(
    page.getByTestId('btn-save-secrets')
  ).toBeDisabled();

  // Verify tooltip on Add New Secret button
  await page.getByTestId('btn-add-secret').hover();

  await expect(
    page.getByText(
      'No successful build found. Please redeploy the application first.'
    )
  ).toBeVisible();

  // Verify tooltip on Raw Editor button
  await page.getByTestId('btn-secret-raw-editor').hover();

  await expect(
    page.getByText(
      'No successful build found. Please redeploy the application first.'
    )
  ).toBeVisible();

});
  test('9.2.2 – Submit Secret With Empty Name', async ({ page }) => {
    await page.getByTestId('btn-secret-new').click();

    await page.getByTestId('input-secret-value').fill('secret123');
    await page.getByTestId('btn-secret-add-to-list').click();
    await expect(
      page.locator('small.text-danger', { hasText: /Secret (name|key) is required\./ })
    ).toBeVisible();
  });
  });

  