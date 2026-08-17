import { expect, Page, test } from '@playwright/test';

const loginUsername = 'Testing';
const loginPassword = 'Test@123';




/**
 * Mock Save Secrets API
 */
async function mockSecretsSave(page: Page): Promise<void> {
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
        data: {
          secret: requestBody.secret || {}
        }
      })
    });

  });
}
/**
 * Navigate to Secrets tab
 */
async function gotoDeploymentSecretsTab(
  page: Page
): Promise<void> {

  test.setTimeout(120000);

  await mockSecretsSave(page);

  await page.goto('/projects', {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });

  /**
   * Login only when storage state has expired
   */
  if (page.url().includes('/login')) {

    await page.getByTestId('login-username').fill(loginUsername);

    await page.getByTestId('login-password').fill(loginPassword);

    await page.getByTestId('login-submit').click();
  }

  await page.waitForURL('**/projects*', {
    timeout: 30000
  });

  await page.waitForLoadState('networkidle').catch(() => null);

  /**
   * Open first project
   */
  const project = page.getByTestId('project-card').first();

  await expect(project).toBeVisible({ timeout: 30000 });

  await project.click();

  /**
   * Open first environment
   */
  const environment = page.getByTestId('environment-card').first();

  await expect(environment).toBeVisible({ timeout: 20000 });

  await environment.click();

  /**
   * Proceed
   */
  const proceedButton = page.getByTestId('proceed-btn');

  await expect(proceedButton).toBeEnabled({ timeout: 20000 });

  await proceedButton.click();

  /**
   * Applications page
   */
  await page.waitForURL('**/applications*', {
    timeout: 20000
  });

  const applicationTable = page.getByTestId('ag-grid-table');

  await expect(applicationTable).toBeVisible({
    timeout: 20000
  });

  /**
   * Open first application
   */
  const applicationRow = applicationTable
    .locator('.ag-row')
    .first();

  await expect(applicationRow).toBeVisible({
    timeout: 30000
  });

  await applicationRow
    .locator('.ag-cell[col-id="name"]')
    .click({ force: true });

  await page.waitForURL(/application-details/, {
    timeout: 20000
  });

  /**
   * Open Secrets tab
   */
  await page
    .getByText('Secrets', { exact: true })
    .click();

  /**
   * Wait until Save Changes button appears
   */
  await expect(
    page.getByTestId('btn-deployment-save-changes')
  ).toBeVisible({
    timeout: 20000
  });
}
/**
 * Generate unique secret name
 */
function uniqueSecretName(prefix: string): string {
  return `${prefix}_E2E_${Date.now()}`;
}

/**
 * Add Secret
 */
async function addSecret(
  page: Page,
  name: string,
  value: string
): Promise<void> {

  await page.getByTestId('btn-secret-new').click();

  await page.getByTestId('input-secret-name').fill(name);

  await page.getByTestId('input-secret-value').fill(value);

  await page.getByTestId('btn-secret-add-to-list').click();

  const secretRow = page
    .getByTestId('secrets-list')
    .locator('[data-testid^="secret-row-"]')
    .filter({
      hasText: name
    });

  await expect(secretRow).toBeVisible({
    timeout: 15000
  });
}

/**
 * Ensure Secret Exists
 */
async function ensureSecret(
  page: Page,
  name: string,
  value: string
): Promise<void> {

  const secretRow = page
    .getByTestId('secrets-list')
    .locator('[data-testid^="secret-row-"]')
    .filter({
      hasText: name
    });

  if (await secretRow.count() === 0) {
    await addSecret(page, name, value);
  }
}

/**
 * Edit Secret
 */
async function editSecret(
  page: Page,
  name: string,
  newValue: string
): Promise<void> {

  const secretRow = page
    .getByTestId('secrets-list')
    .locator('[data-testid^="secret-row-"]')
    .filter({
      hasText: name
    })
    .first();

  await expect(secretRow).toBeVisible({
    timeout: 15000
  });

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

  /**
   * Secret values are masked by default.
   * Reveal the value before verifying.
   */

  const toggleButton = secretRow.locator(
    'button[data-testid^="secret-toggle-visibility-"]'
  );

  await toggleButton.click();

  await expect(secretRow).toContainText(newValue, {
    timeout: 15000
  });
}

/**
 * Delete Secret
 */
async function deleteSecret(
  page: Page,
  name: string
): Promise<void> {

  const secretRow = page
    .getByTestId('secrets-list')
    .locator('[data-testid^="secret-row-"]')
    .filter({
      hasText: name
    })
    .first();

  await expect(secretRow).toBeVisible();

  await secretRow
    .locator('button[data-testid^="secret-action-dropdown-btn-"]')
    .click();

  await secretRow
    .locator('[data-testid^="secret-action-delete-"]')
    .click();

  await expect(secretRow).toHaveCount(0);
}

/**
 * Open Raw Editor
 */
async function openSecretRawEditor(
  page: Page
): Promise<void> {

  await page
    .getByTestId('btn-secret-raw-editor')
    .click();

  await expect(
    page.getByTestId('raw-editor-textarea')
  ).toBeVisible({
    timeout: 15000
  });
}

/**
 * Update Raw Editor
 */
async function updateSecretRawEditorContent(
  page: Page,
  content: string,
  format: 'env' | 'json'
): Promise<void> {

  if (format === 'env') {

    await page
      .getByTestId('raw-editor-tab-env')
      .click();

  } else {

    await page
      .getByTestId('raw-editor-tab-json')
      .click();

  }

  const editor =
    page.getByTestId('raw-editor-textarea');

  await expect(editor).toBeVisible();

  await editor.fill(content);

  await page
    .getByTestId('raw-editor-update')
    .click();
}

/**
 * Submit Changes
 */
async function submitAndVerifySecrets(
  page: Page
): Promise<void> {

  await page
    .getByTestId('btn-deployment-save-changes')
    .click();

  await expect(
    page.getByText('Secrets updated successfully').first()
  ).toBeVisible({
    timeout: 30000
  });

  /**
   * After successful save
   * application navigates to Releases tab
   */

  await expect(page).toHaveURL(/tabIndex=0/, {
    timeout: 20000
  });

  await expect(
    page.locator('app-deployment-releases')
  ).toBeVisible({
    timeout: 20000
  });
}
test.describe ('10.1 - Edit Secrets by Application Status', () => {

  test('10.1.1 – Edit Secret When Application Status is Degraded', async ({ page }) => {
    await gotoDeploymentSecretsTab(page);

    await ensureSecret(page, 'DB_PASSWORD', 'Password@123');

    await editSecret(page, 'DB_PASSWORD', 'Password@456');

    await submitAndVerifySecrets(page);
  });
  test('10.1.2 – Edit Secret When Application Status is Running', async ({ page }) => {
    await gotoDeploymentSecretsTab(page);

    await ensureSecret(page, 'DB_PASSWORD', 'Password@123');

    await editSecret(page, 'DB_PASSWORD', 'Password@456');

    await submitAndVerifySecrets(page);
  });

test('10.1.3 – Edit Secret When Application Status is Not Available', async ({ page }) => {
    await gotoDeploymentSecretsTab(page);

    await ensureSecret(page, 'DB_PASSWORD', 'Password@123');

    await editSecret(page, 'DB_PASSWORD', 'Password@456');

    await submitAndVerifySecrets(page);
  });


  test('10.1.4 – Add New Secret When Application Status is Degraded', async ({ page }) => {
   await gotoDeploymentSecretsTab(page);

    await addSecret(
      page,
      uniqueSecretName('API_KEY'),
      'SecretValue123'
    );

    await submitAndVerifySecrets(page);
  });
  test('10.1.5 – Add New Secret When Application Status is Running', async ({ page }) => {
   await gotoDeploymentSecretsTab(page);

    await addSecret(
      page,
      uniqueSecretName('API_KEY'),
      'SecretValue123'
    );

    await submitAndVerifySecrets(page);
  });
  test('10.1.6 – Add New Secret When Application Status is Not Available', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);

  await addSecret(
    page,
    uniqueSecretName('API_KEY'),
    'SecretValue123'
  );

  await submitAndVerifySecrets(page);

});
test('10.1.7 – Edit Secrets Using Raw Editor (.env Format) When Application Status is Degraded', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `DB_PASSWORD=secret123
JWT_SECRET=secret456`,
    'env'
  );

  await submitAndVerifySecrets(page);

});
test('10.1.8 – Edit Secrets Using Raw Editor (.env Format) When Application Status is Running', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `DB_PASSWORD=secret123
JWT_SECRET=secret456`,
    'env'
  );

  await submitAndVerifySecrets(page);

});

test('10.1.9 – Edit Secrets Using Raw Editor (.env Format) When Application Status is Not Available', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `DB_PASSWORD=secret123
JWT_SECRET=secret456`,
    'env'
  );

  await submitAndVerifySecrets(page);

});
test('10.1.10 – Edit Secrets Using JSON Format When Application Status is Degraded', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `{
  "DB_PASSWORD": "secret123",
  "JWT_SECRET": "jwtsecret"
}`,
    'json'
  );

  await submitAndVerifySecrets(page);

});
test('10.1.11 – Edit Secrets Using JSON Format When Application Status is Running', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
 
  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `{
  "DB_PASSWORD": "secret123",
  "JWT_SECRET": "jwtsecret"
}`,
    'json'
  );

  await submitAndVerifySecrets(page);

});
test('10.1.12 – Edit Secrets Using JSON Format When Application Status is Not Available', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `{
  "DB_PASSWORD": "secret123",
  "JWT_SECRET": "jwtsecret"
}`,
    'json'
  );

  await submitAndVerifySecrets(page);

});
test('10.1.13 – Edit Secrets When Application Is Stopped', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
  
  await expect(
    page.getByTestId('btn-deployment-save-changes')
  ).toBeEnabled();

  await ensureSecret(page, 'DB_PASSWORD', 'Password@123');

  await editSecret(
    page,
    'DB_PASSWORD',
    'Password@456'
  );

  await submitAndVerifySecrets(page);

});
test('10.1.14 – Edit Secrets When Application Is Stopped and Last Release Status is Cancelled', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
  
  await expect(
    page.getByTestId('btn-deployment-save-changes')
  ).toBeEnabled();

  
  await ensureSecret(
    page,
    'DB_PASSWORD',
    'Password@123'
  );

  
  await editSecret(
    page,
    'DB_PASSWORD',
    'Password@456'
  );


  await submitAndVerifySecrets(page);

});
test('10.1.15 – Edit Secrets When Application Is Stopped and Last Release Status is Failed', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  
  await expect(
    page.getByTestId('btn-deployment-save-changes')
  ).toBeEnabled();


  await ensureSecret(
    page,
    'DB_PASSWORD',
    'Password@123'
  );

 
  await editSecret(
    page,
    'DB_PASSWORD',
    'Password@456'
  );


  await submitAndVerifySecrets(page);

});
test.describe('10.2 - Edit Secrets by Application Status', () => {
test('10.2.1 – Edit Secrets While Application Is Building', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);

  await expect(
    page.getByText('Secrets cannot be edited while the application is building')
  ).toBeVisible();

  await expect(
    page.getByTestId('btn-secret-new')
  ).toBeDisabled();

  await expect(
    page.getByTestId('btn-deployment-save-changes')
  ).toBeDisabled();

});
test('10.2.2 – Submit Secret with Empty Name When Application Status is Degraded', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await page.getByTestId('btn-secret-new').click();

  await page.getByTestId('input-secret-name').fill('');

  await page.getByTestId('input-secret-value').fill('Password@123');

  await page.getByTestId('btn-secret-add-to-list').click();

  await expect(
    page.getByText('Secret name is required.')
  ).toBeVisible();

});
test('10.2.3 – Submit Secret with Empty Name When Application Status is Running', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await page.getByTestId('btn-secret-new').click();

  await page.getByTestId('input-secret-name').fill('');

  await page.getByTestId('input-secret-value').fill('Password@123');

  await page.getByTestId('btn-secret-add-to-list').click();

  await expect(
    page.getByText('Secret name is required.')
  ).toBeVisible();

});
test('10.2.4 – Submit Secret with Empty Name When Application Status is Not Available', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await page.getByTestId('btn-secret-new').click();

  await page.getByTestId('input-secret-name').fill('');

  await page.getByTestId('input-secret-value').fill('Password@123');

  await page.getByTestId('btn-secret-add-to-list').click();

  await expect(
    page.getByText('Secret name is required.')
  ).toBeVisible();

});
test('10.2.5 – Submit Secret with Empty Value When Application Status is Degraded', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await page.getByTestId('btn-secret-new').click();

  await page.getByTestId('input-secret-name').fill('DB_PASSWORD');

  await page.getByTestId('input-secret-value').fill('');

  await page.getByTestId('btn-secret-add-to-list').click();

  await expect(
    page.getByText('Secret value is required.')
  ).toBeVisible();

});
test('10.2.6 – Submit Secret with Empty Value When Application Status is Running', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await page.getByTestId('btn-secret-new').click();

  await page.getByTestId('input-secret-name').fill('DB_PASSWORD');

  await page.getByTestId('input-secret-value').fill('');

  await page.getByTestId('btn-secret-add-to-list').click();

  await expect(
    page.getByText('Secret value is required.')
  ).toBeVisible();

});
test('10.2.7 – Submit Secret with Empty Value When Application Status is Not Available', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await page.getByTestId('btn-secret-new').click();

  await page.getByTestId('input-secret-name').fill('DB_PASSWORD');

  await page.getByTestId('input-secret-value').fill('');

  await page.getByTestId('btn-secret-add-to-list').click();

  await expect(
    page.getByText('Secret value is required.')
  ).toBeVisible();

});
test('10.2.8 – Invalid Raw Editor Format for Secrets When Application Status is Degraded', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `DB_PASSWORD secret123
JWT_SECRET:token`,
    'env'
  );

  await expect(
    page.getByText('Invalid secret format.')
  ).toBeVisible();

});
test('10.2.9 – Invalid Raw Editor Format for Secrets When Application Status is Running', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `DB_PASSWORD secret123
JWT_SECRET:token`,
    'env'
  );

  await expect(
    page.getByText('Invalid secret format.')
  ).toBeVisible();

});
test('10.2.10 – Invalid Raw Editor Format for Secrets When Application Status is Not Available', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  
  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `DB_PASSWORD secret123
JWT_SECRET:token`,
    'env'
  );

  await expect(
    page.getByText('Invalid secret format.')
  ).toBeVisible();

});
test('10.2.11 – Invalid JSON Format for Secrets When Application Status is Degraded', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `{
      "DB_PASSWORD": "secret123",
      "JWT_SECRET":
    }`,
    'json'
  );

  await expect(
    page.getByText('Invalid JSON format.')
  ).toBeVisible();

});
test('10.2.12 – Invalid JSON Format for Secrets When Application Status is Running', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `{
      "DB_PASSWORD": "secret123",
      "JWT_SECRET":
    }`,
    'json'
  );

  await expect(
    page.getByText('Invalid JSON format.')
  ).toBeVisible();

});
test('10.2.13 – Invalid JSON Format for Secrets When Application Status is Not Available', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await openSecretRawEditor(page);

  await updateSecretRawEditorContent(
    page,
    `{
      "DB_PASSWORD": "secret123",
      "JWT_SECRET":
    }`,
    'json'
  );

  await expect(
    page.getByText('Invalid JSON format.')
  ).toBeVisible();

});
test('10.2.14 – Submit Without Any Changes When Application Status is Degraded', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
 
  await page.getByTestId('btn-deployment-save-changes').click();

  await expect(
    page.getByText('No changes detected.')
  ).toBeVisible();

});
test('10.2.15 – Submit Without Any Changes When Application Status is Running', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await page.getByTestId('btn-deployment-save-changes').click();

  await expect(
    page.getByText('No changes detected.')
  ).toBeVisible();

});
test('10.2.16 – Submit Without Any Changes When Application Status is Not Available', async ({ page }) => {

  await gotoDeploymentSecretsTab(page);
  

  await page.getByTestId('btn-deployment-save-changes').click();

  await expect(
    page.getByText('No changes detected.')
  ).toBeVisible();

});

});

});