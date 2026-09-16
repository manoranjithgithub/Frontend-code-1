import { test, expect, APIRequestContext, Page } from '@playwright/test';
import { credentials } from './env';
import { createApiContext, listEnvironments, listProjects } from './helpers/api';

async function login(page: Page): Promise<void> {
  await page.goto('/login');

  const username = page.locator('input[formcontrolname="username"]');
  if (await username.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await username.fill(credentials.username);
    await page.locator('input[formcontrolname="password"]').fill(credentials.password);
    await page.getByTestId('btn-login').click();
  }

  await page.waitForURL('**/projects**');
}

async function responseJson(response: { ok(): boolean; status(): number; text(): Promise<string> }, action: string) {
  const body = await response.text();
  if (!response.ok()) {
    throw new Error(`${action} failed with ${response.status()}: ${body}`);
  }
  return body ? JSON.parse(body) : {};
}

async function deleteApplications(
  page: Page,
  project: { id: string; name: string },
  environment: { id: string; name: string }
): Promise<void> {
  let applicationsRemain = true;
  while (applicationsRemain) {
    await page.evaluate(({ projectData, environmentData }) => {
      localStorage.setItem('project', JSON.stringify(projectData));
      localStorage.setItem('environment', JSON.stringify(environmentData));
    }, { projectData: project, environmentData: environment });

    await page.goto('/applications', {
      waitUntil: 'commit',
      timeout: 60_000,
    });

    await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60_000 });
    const rows = page.locator('.ag-row');
    const emptyMessage = /You do not have applications/i;
    await expect
      .poll(async () => (await rows.count()) > 0 || emptyMessage.test(await page.locator('body').innerText()), {
        timeout: 60_000,
        message: `Application list did not finish loading for environment "${environment.name}"`,
      })
      .toBe(true);

    if (await rows.count() === 0) {
      console.log(`[cleanup] environment "${environment.name}" has no applications; deleting environment`);
      applicationsRemain = false;
      continue;
    }

    const applicationRow = rows.first();
    const applicationName = (await applicationRow.locator('.ag-cell[col-id="name"]').innerText()).trim();
    await applicationRow.locator('.ag-cell[col-id="name"]').click();
    await expect(page).toHaveURL(/.*\/applications\/application-details.*/, { timeout: 60_000 });

    const actionsButton = page.locator('button.action-dropdown-toggle').first();
    await expect(actionsButton).toBeVisible({ timeout: 60_000 });
    await actionsButton.click();

    const deleteAction = page.locator('a.dropdown-item.delete-action').first();
    await expect(deleteAction).toBeVisible({ timeout: 60_000 });
    await deleteAction.click();

    const modal = page.locator('app-confirmation-modal');
    await expect(modal).toBeVisible({ timeout: 60_000 });
    await modal.locator('input').first().fill(applicationName);
    const confirmButton = modal.getByTestId('confirmation-confirm-btn');
    await expect(confirmButton).toBeEnabled({ timeout: 60_000 });
    await confirmButton.click();
    await expect(page).toHaveURL(/.*\/applications$/, { timeout: 60_000 });
  }
}

async function deleteTools(
  page: Page,
  project: { id: string; name: string },
  environment: { id: string; name: string }
): Promise<void> {
  let toolsRemain = true;
  while (toolsRemain) {
    await page.evaluate(({ projectData, environmentData }) => {
      localStorage.setItem('project', JSON.stringify(projectData));
      localStorage.setItem('environment', JSON.stringify(environmentData));
    }, { projectData: project, environmentData: environment });

    await page.goto('/tools', { waitUntil: 'commit', timeout: 60_000 });
    await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60_000 });

    const rows = page.locator('.ag-row');
    const emptyMessage = /You do not have|0 to 0 of 0/i;
    await expect
      .poll(async () => (await rows.count()) > 0 || emptyMessage.test(await page.locator('body').innerText()), {
        timeout: 60_000,
        message: `Tool list did not finish loading for environment "${environment.name}"`,
      })
      .toBe(true);

    if (await rows.count() === 0) {
      toolsRemain = false;
      continue;
    }

    const row = rows.first();
    const toolName = (await row.locator('.ag-cell[col-id="name"]').innerText()).trim();
    await row.locator('.ag-cell[col-id="name"]').click();
    await expect(page).toHaveURL(/.*\/tools\/view-tool.*/, { timeout: 60_000 });

    const actionsButton = page.locator('button.action-dropdown-toggle').first();
    await expect(actionsButton).toBeVisible({ timeout: 60_000 });
    await actionsButton.click();
    await page.locator('a.dropdown-item.delete-action').first().click();

    const modal = page.locator('app-confirmation-modal');
    await expect(modal).toBeVisible({ timeout: 60_000 });
    await modal.locator('input').first().fill(toolName);
    await expect(modal.getByTestId('confirmation-confirm-btn')).toBeEnabled({ timeout: 60_000 });
    await modal.getByTestId('confirmation-confirm-btn').click();
    await expect(page.locator('.toast-message')).toContainText(/deleted successfully/i);
  }
}

async function deleteAiModels(
  page: Page,
  project: { id: string; name: string },
  environment: { id: string; name: string }
): Promise<void> {
  let modelsRemain = true;
  while (modelsRemain) {
    await page.evaluate(({ projectData, environmentData }) => {
      localStorage.setItem('project', JSON.stringify(projectData));
      localStorage.setItem('environment', JSON.stringify(environmentData));
    }, { projectData: project, environmentData: environment });

    await page.goto('/llm-models', { waitUntil: 'commit', timeout: 60_000 });
    await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60_000 });

    const rows = page.locator('.ag-row');
    const emptyMessage = /You do not have|0 to 0 of 0/i;
    await expect
      .poll(async () => (await rows.count()) > 0 || emptyMessage.test(await page.locator('body').innerText()), {
        timeout: 60_000,
        message: `AI model list did not finish loading for environment "${environment.name}"`,
      })
      .toBe(true);

    if (await rows.count() === 0) {
      modelsRemain = false;
      continue;
    }

    const row = rows.first();
    await row.locator('button.btn-icon').last().click();
    await page.getByTestId('llm-action-delete').click();

    const modal = page.locator('app-confirmation-modal');
    await expect(modal).toBeVisible({ timeout: 60_000 });
    await modal.getByTestId('confirmation-confirm-btn').click();
    await expect(page.locator('.toast-message')).toContainText(/deleted successfully/i);
  }
}

async function deleteEnvironment(api: APIRequestContext, environmentId: string, environmentName: string): Promise<boolean> {
  const response = await api.delete(`/project/v1/environments?id=${environmentId}`);
  if (!response.ok()) {
    const body = await response.text();
    if (response.status() === 400 && body.includes('active deployments')) {
      console.warn(`[cleanup] skipping environment "${environmentName}": active deployments remain`);
      return false;
    }

    throw new Error(`Deleting environment "${environmentName}" failed with ${response.status()}: ${body}`);
  }

  return true;
}

async function deleteProject(api: APIRequestContext, projectId: string, projectName: string): Promise<void> {
  const response = await api.delete(`/project/v1/projects/${projectId}`);
  await responseJson(response, `Deleting project "${projectName}"`);
}

test('clean all projects', async ({ page }) => {
  test.setTimeout(30 * 60 * 1000);
  await login(page);

  const api = await createApiContext();
  const projects = await listProjects(api);

  if (projects.length === 0) {
    console.log('[cleanup] no projects found; nothing to clean up');
    await api.dispose();
    return;
  }

  for (const project of projects) {
    const environments = await listEnvironments(api, project.id);

    if (environments.length === 0) {
      await deleteProject(api, project.id, project.name);
      continue;
    }

    let allEnvironmentsDeleted = true;
    for (const environment of environments) {
      await deleteApplications(page, project, environment);
      await deleteTools(page, project, environment);
      await deleteAiModels(page, project, environment);
      const deleted = await deleteEnvironment(api, environment.id, environment.name);
      allEnvironmentsDeleted = allEnvironmentsDeleted && deleted;
    }

    if (allEnvironmentsDeleted) {
      await deleteProject(api, project.id, project.name);
    } else {
      console.warn(`[cleanup] keeping project "${project.name}" because an environment was skipped`);
    }
  }

  await api.dispose();
});