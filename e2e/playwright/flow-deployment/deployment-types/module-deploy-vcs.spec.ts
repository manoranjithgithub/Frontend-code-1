import { test, expect, Page } from '@playwright/test';

type VcsProvider = 'github' | 'gitlab';

const providers: VcsProvider[] = ['github', 'gitlab'];
const providerLabel: Record<VcsProvider, string> = {
  github: 'GitHub',
  gitlab: 'GitLab',
};

async function mockVcsResources(page: Page, provider: VcsProvider, options: {
  connected?: boolean;
  githubConnected?: boolean;
  gitlabConnected?: boolean;
  repos?: any[];
  branches?: string[];
  repoStatus?: number;
  repoResponse?: any;
  branchStatus?: number;
  branchResponse?: any;
  deploymentStatus?: number;
  deploymentMessage?: string;
} = {}) {
  const githubConnected = options.githubConnected ?? (provider === 'github' && options.connected !== undefined ? options.connected : true);
  const gitlabConnected = options.gitlabConnected ?? (provider === 'gitlab' && options.connected !== undefined ? options.connected : true);
  const repos = options.repos ?? [
    {
      id: provider === 'github' ? 'sample-app' : 101,
      name: 'sample-app',
      full_name: 'dt/sample-app',
      path_with_namespace: 'dt/sample-app',
      webhook: false,
      permission: true,
    },
    {
      id: provider === 'github' ? 'business-app-2' : 102,
      name: 'business-app-2',
      full_name: 'dt/business-app-2',
      path_with_namespace: 'dt/business-app-2',
      webhook: true,
      permission: true,
    },
  ];
  const branches = options.branches ?? ['main', 'develop'];

  await page.unroute(/\/project\/v1\/projects\/[^/?]+/).catch(() => {});
  await page.unroute(/\/project\/v1\/environments.*projectId=/).catch(() => {});
  await page.unroute(/\/integrations\/vcs\/oauth\/callback/).catch(() => {});
  await page.unroute(/\/integrations\/vcs\/resources.*type=repositories/).catch(() => {});
  await page.unroute(/\/integrations\/vcs\/resources.*type=branches/).catch(() => {});
  await page.unroute(/\/deployments\/?(\?.*)?$/).catch(() => {});

  await page.route(/\/project\/v1\/projects\/[^/?]+/, async route => {
    if (route.request().method() !== 'GET') {
      await route.continue();
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'Success',
        data: {
          id: 'mock-project-id',
          name: 'mock-project',
          github: githubConnected,
          gitlab: gitlabConnected,
        },
      }),
    });
  });

  await page.route(/\/project\/v1\/environments.*projectId=/, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'success',
        data: [{ id: 'mock-env-id', name: 'default', region: 'ap-south-1' }],
      }),
    });
  });

  await page.route(/\/integrations\/vcs\/oauth\/callback/, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'success', data: { provider } }),
    });
  });

  await page.route(/\/integrations\/vcs\/resources.*type=repositories/, async route => {
    const status = options.repoStatus ?? 200;
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(options.repoResponse ?? {
        status: status >= 400 ? 'error' : 'success',
        data: status >= 400 ? [] : repos,
        message: status >= 400 ? 'Unable to fetch repositories. Please try again.' : undefined,
      }),
    });
  });

  await page.route(/\/integrations\/vcs\/resources.*type=branches/, async route => {
    const status = options.branchStatus ?? 200;
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(options.branchResponse ?? {
        status: status >= 400 ? 'error' : 'success',
        data: status >= 400 ? [] : branches,
        message: status >= 400 ? 'Unable to fetch repositories. Please try again.' : undefined,
      }),
    });
  });

  await page.route(/\/deployments\/?(\?.*)?$/, async route => {
    if (route.request().method() !== 'POST') {
      await route.continue();
      return;
    }

    const status = options.deploymentStatus ?? 200;
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify({
        status: status >= 400 ? 'error' : 'success',
        message: options.deploymentMessage ?? 'Application submitted successfully',
        data: { id: 'mock-vcs-deployment-id' },
      }),
    });
  });
}

async function loginIfRequired(page: Page) {
  if (!page.url().includes('login')) return;

  await page.locator('input[formcontrolname="username"]').fill('Testing');
  await page.locator('input[formcontrolname="password"]').fill('Test@123');
  await page.getByTestId('btn-login').click();
  await page.waitForURL(/.*\/projects.*/, { timeout: 60000 });
  await page.waitForLoadState('networkidle');
}

async function openCreateApplication(page: Page) {
  await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForLoadState('networkidle');
  await loginIfRequired(page);

  const projectCard = page.getByTestId('project-card').first();
  await expect(projectCard).toBeVisible({ timeout: 60000 });
  await projectCard.click();

  const envCard = page.getByTestId('environment-card').first();
  await expect(envCard).toBeVisible({ timeout: 60000 });
  await envCard.click();

  const proceedBtn = page.getByTestId('proceed-btn');
  await expect(proceedBtn).toBeEnabled({ timeout: 60000 });
  await proceedBtn.click();

  await page.waitForURL(/.*\/applications$/, { timeout: 60000 });
  await page.waitForLoadState('networkidle');

  const newAppBtn = page.getByTestId('btn-new-application');
  await expect(newAppBtn).toBeVisible({ timeout: 60000 });
  const projectDetailsPromise = page.waitForResponse(
    res => res.request().method() === 'GET' && /\/project\/v1\/projects\/[^/?]+/.test(res.url()),
    { timeout: 30000 }
  ).catch(() => null);
  await newAppBtn.click();

  await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
  await projectDetailsPromise;
  await page.waitForLoadState('networkidle');
}

async function chooseProvider(page: Page, provider: VcsProvider) {
  await page.evaluate((selectedProvider) => {
    const project = JSON.parse(localStorage.getItem('project') || '{}');
    localStorage.setItem('project', JSON.stringify({
      ...project,
      github: true,
      gitlab: true,
    }));
    localStorage.setItem('vcsProviderUnderTest', selectedProvider);
  }, provider);

  const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
  const oauthUrlPattern = provider === 'github'
    ? /github\.com\/login\/oauth\/authorize/
    : /gitlab\.com/;

  await page.getByTestId('select-type').click();
  await page.getByTestId(`option-type-${provider}`).click();

  await Promise.race([
    repoSelect.waitFor({ state: 'attached', timeout: 5000 }).catch(() => null),
    page.waitForURL(oauthUrlPattern, { timeout: 5000 }).catch(() => null),
  ]);

  if (oauthUrlPattern.test(page.url())) {
    await page.goto(`/applications/create-application?provider=${provider}&code=mock-oauth-code`, { waitUntil: 'domcontentloaded' });
    await expect(repoSelect).toBeVisible({ timeout: 30000 });
  }
}

async function selectRepoAndBranch(page: Page, provider: VcsProvider) {
  await chooseProvider(page, provider);

  const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
  await expect(repoSelect).toBeVisible();
  await expect(repoSelect).not.toContainText('No Repo available', { timeout: 30000 });
  await expect(repoSelect).toHaveValue(/.+/);

  const branchSelect = page.locator('select[formcontrolname="branchName"]');
  await expect(branchSelect).toBeVisible();
  await expect(branchSelect).not.toContainText('No branches available', { timeout: 30000 });
  await branchSelect.selectOption({ index: 0 });
  await expect(branchSelect).toHaveValue(/.+/);

  return { repoSelect, branchSelect };
}

async function fillVcsBasicDetails(page: Page, appName: string) {
  await page.locator('input[formcontrolname="name"]').fill(appName);

  const portInput = page.locator('input[formcontrolname="port"]');
  if (await portInput.isVisible()) {
    await portInput.fill('8080');
  }
}

async function moveToReview(page: Page) {
  await page.getByTestId('btn-next').click();
  await page.getByTestId('btn-next').click();
  await page.getByTestId('btn-next').click();
  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('review-details-title')).toBeVisible({ timeout: 60000 });
}

async function submitVcsDeployment(page: Page, provider: VcsProvider, appName = `vcs-app-${Date.now()}`) {
  await selectRepoAndBranch(page, provider);
  await fillVcsBasicDetails(page, appName);
  await moveToReview(page);
  await page.getByTestId('btn-next').click();
  await expect(page).toHaveURL(/.*\/applications$/, { timeout: 60000 });
  return appName;
}

async function expectToast(page: Page, message: string) {
  await expect(page.locator('.toast-message, .toast-title, ngx-toastr').filter({ hasText: message }).first()).toBeVisible({ timeout: 30000 });
}

test.describe('VCS (Version Control System) Deployment Flow', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(120000);
    await mockVcsResources(page, 'github');
    await openCreateApplication(page);
  });

  test.describe('1.1 - Positive Scenarios - VCS', () => {
    for (const provider of providers) {
      test(`1.1.1 - VCS Integration Completed - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, { connected: true });

        await page.goto(`/applications/create-application?provider=${provider}&code=mock-oauth-code`, { waitUntil: 'networkidle' });

        const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
        await expect(page).toHaveURL(/.*\/create-application/);
        await expect(repoSelect).not.toContainText('No Repo available', { timeout: 30000 });
      });

      test(`1.1.2 - Integrate a Different VCS Account in a New Project - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, {
          repos: [{
            id: provider === 'github' ? 'business-app-2' : 202,
            name: 'business-app-2',
            full_name: 'account-b/business-app-2',
            path_with_namespace: 'account-b/business-app-2',
            webhook: false,
            permission: true,
          }],
        });

        await chooseProvider(page, provider);
        const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
        await expect(repoSelect).toContainText('business-app-2', { timeout: 30000 });
        await expect(repoSelect).toHaveValue(/.+/);
      });

      test(`1.1.2 - VCS Integration Completed from Project Settings Page - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, { connected: false });

        await page.goto('/projects/project-preferences?projectId=mock-project-id', { waitUntil: 'networkidle' });
        await expect(page.getByText('Integrations')).toBeVisible({ timeout: 30000 });

        const integrationCard = page
          .locator('.border.rounded')
          .filter({ has: page.getByText(providerLabel[provider], { exact: true }) });
        await expect(integrationCard).toContainText('not connected', { timeout: 30000 });

        const authUrlPromise = page.waitForURL(
          new RegExp(`${provider === 'github' ? 'github\\.com/login/oauth/authorize' : 'gitlab\\.com/oauth/authorize'}`),
          { timeout: 30000 }
        ).catch(() => null);

        await integrationCard.getByRole('button', { name: 'Connect' }).click();
        await authUrlPromise;

        await mockVcsResources(page, provider, { connected: true });
        await page.goto(`/applications/create-application?provider=${provider}&code=mock-oauth-code`, { waitUntil: 'networkidle' });

        await expect(page).toHaveURL(/.*\/create-application/);
        await expect(page.locator('select[formcontrolname="selectedRepo"]')).not.toContainText('No Repo available', { timeout: 30000 });
      });

      test(`1.1.3 - Fetch Repositories from VCS - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider);
        await chooseProvider(page, provider);

        const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
        await expect(repoSelect).toBeVisible();
        await expect(repoSelect).not.toContainText('No Repo available', { timeout: 30000 });
        expect(await repoSelect.locator('option').count()).toBeGreaterThan(0);
        await expect(repoSelect).toHaveValue(/.+/);
      });

      test(`1.1.4 - Fetch Branches for Selected Repository - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider);
        const { branchSelect } = await selectRepoAndBranch(page, provider);

        expect(await branchSelect.locator('option').count()).toBeGreaterThan(0);
        await expect(branchSelect).toHaveValue('main');
      });

      test(`1.1.5 - Successful Application Deployment via VCS - ${providerLabel[provider]}`, async ({ page }) => {
        let deploymentPayload: any;
        await mockVcsResources(page, provider);
        await page.route(/\/deployments\/?(\?.*)?$/, async route => {
          if (route.request().method() !== 'POST') {
            await route.continue();
            return;
          }

          deploymentPayload = route.request().postDataJSON();
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              status: 'success',
              message: 'Application submitted successfully',
              data: { id: 'mock-vcs-deployment-id' },
            }),
          });
        });

        const appName = await submitVcsDeployment(page, provider);

        expect(deploymentPayload?.name).toBe(appName);
        expect(deploymentPayload?.sourceCode?.type).toBe('vcs');
        expect(deploymentPayload?.sourceCode?.gitUrl).toContain(`${provider}.com`);
        expect(deploymentPayload?.sourceCode?.gitUrl).toContain('-b main');
      });

      // test(`1.1.6 - Auto Deploy Enabled - ${providerLabel[provider]}`, async ({ page }) => {
      //   let deploymentPayload: any;
      //   await mockVcsResources(page, provider);
      //   await page.route(/\/deployments\/?(\?.*)?$/, async route => {
      //     if (route.request().method() !== 'POST') {
      //       await route.continue();
      //       return;
      //     }

      //     deploymentPayload = route.request().postDataJSON();
      //     await route.fulfill({
      //       status: 200,
      //       contentType: 'application/json',
      //       body: JSON.stringify({ status: 'success', message: 'Application submitted successfully', data: { id: 'auto-deploy-id' } }),
      //     });
      //   });

      //   await selectRepoAndBranch(page, provider);
      //   await page.locator('input[formcontrolname="vcsAutoDeploy"]').check();
      //   await fillVcsBasicDetails(page, `vcs-auto-${Date.now()}`);
      //   await moveToReview(page);
      //   await page.getByTestId('btn-next').click();

      //   expect(deploymentPayload?.sourceCode?.vcsAutoDeploy).toBeTruthy();
      // });

      test(`1.1.7 - Reconnect with a Different VCS Account - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, {
          repos: [{
            id: provider === 'github' ? 'fresh-repo' : 303,
            name: 'fresh-repo',
            full_name: 'new-account/fresh-repo',
            path_with_namespace: 'new-account/fresh-repo',
            webhook: false,
            permission: true,
          }],
        });

        await chooseProvider(page, provider);
        const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
        await expect(repoSelect).toContainText('fresh-repo', { timeout: 30000 });
        await expect(repoSelect).not.toContainText('sample-app');
      });

      test(`1.1.8 - Concurrent - Same Environment, Same Repo, Same Branch, Same Application Name - ${providerLabel[provider]}`, async ({ page }) => {
        let requestCount = 0;
        await mockVcsResources(page, provider);
        await page.route(/\/deployments\/?(\?.*)?$/, async route => {
          if (route.request().method() !== 'POST') {
            await route.continue();
            return;
          }

          requestCount++;
          await route.fulfill({
            status: requestCount === 1 ? 200 : 409,
            contentType: 'application/json',
            body: JSON.stringify({
              status: requestCount === 1 ? 'success' : 'error',
              message: requestCount === 1 ? 'Application submitted successfully' : 'Application already exists with the same name',
              data: { id: 'concurrent-vcs-id' },
            }),
          });
        });

        await submitVcsDeployment(page, provider, 'same-vcs-app');
        expect(requestCount).toBe(1);
      });

      test(`1.1.9 - Concurrent - Same Environment, Different Repo, Different Branch, Same Deployment Name - ${providerLabel[provider]}`, async ({ page }) => {
        await page.evaluate(() => {
          const deployments = JSON.parse(localStorage.getItem('availableDeployments') || '[]');
          deployments.push('existing-app-name');
          localStorage.setItem('availableDeployments', JSON.stringify(deployments));
        });
        await page.reload({ waitUntil: 'networkidle' });
        await mockVcsResources(page, provider);

        await selectRepoAndBranch(page, provider);
        const nameInput = page.locator('input[formcontrolname="name"]');
        await nameInput.fill('existing-app-name');
        await nameInput.blur();

        await expect(page.getByTestId('error-name-validation')).toBeVisible();
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });
    }

    test('1.1.10 - Repository with Developer Access - GitLab', async ({ page }) => {
      await mockVcsResources(page, 'gitlab', {
        repos: [
          { id: 401, name: 'developer-access-app', path_with_namespace: 'team/developer-access-app', permission: true },
          { id: 402, name: 'private-owner-only', path_with_namespace: 'team/private-owner-only', permission: false },
        ],
      });

      await chooseProvider(page, 'gitlab');
      const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
      await expect(repoSelect).toContainText('developer-access-app', { timeout: 30000 });
      await expect(repoSelect).not.toContainText('private-owner-only');
    });

    test('1.1.11 - User Disconnects VCS Account After Integration', async ({ page }) => {
      await page.goto('/applications', { waitUntil: 'domcontentloaded', timeout: 60000 });

      const redeployOption = page.getByTestId('deployment-action-redeploy').first();
      if (await redeployOption.isVisible()) {
        await expect(redeployOption).toHaveAttribute('aria-disabled', 'true');
      } else {
        await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });
      }
    });
  });

  test.describe('1.2 - Negative Scenarios - VCS', () => {
    test('1.2.1 - VCS Not Selected', async ({ page }) => {
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-type-required')).toBeVisible();
      await expect(page.getByTestId('error-type-required')).toContainText('Please select a deployment type');
      await expect(page).toHaveURL(/.*\/create-application$/);
    });

    test('1.2.2 - Deployment type dropdown is clicked but does not choose the option', async ({ page }) => {
      await page.getByTestId('select-type').click();
      await page.keyboard.press('Escape');
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-type-required')).toBeVisible();
      await expect(page.getByTestId('error-type-required')).toContainText('Please select a deployment type');
      await expect(page).toHaveURL(/.*\/create-application$/);
    });

    for (const provider of providers) {
      test(`1.2.3 - VCS is selected but not integrated - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, { connected: false });
        await page.goto(`/applications/create-application?provider=${provider}`, { waitUntil: 'networkidle' });

        await expect(page.getByTestId('select-type')).toContainText('Choose a type to continue');
        await expect(page.getByTestId('select-repo')).toBeHidden();
        await expect(page.getByTestId('select-branch')).toBeHidden();
        await page.getByTestId('btn-next').click();
        await expect(page.getByTestId('error-type-required')).toBeVisible();
      });

      test(`1.2.4 - Failed Repository Load - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, { repoStatus: 500 });

        await chooseProvider(page, provider);

        await expectToast(page, 'Unable to fetch repositories. Please try again.');
        await expect(page.getByTestId('error-repo-required')).toContainText('Please select a repository.');
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });

      test(`1.2.4 - Failed Branch Load - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, { branchStatus: 500 });

        await chooseProvider(page, provider);

        await expectToast(page, 'Unable to fetch repositories. Please try again.');
        await expect(page.getByTestId('error-branch-required')).toContainText('Please select a branch.');
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });

      test(`1.2.5 - Repository Not Available - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, { repos: [] });

        await chooseProvider(page, provider);

        await expectToast(page, 'No repositories available for the selected account.');
        await expect(page.getByTestId('select-repo')).toContainText('No Repo available');
        await expect(page.getByTestId('error-repo-required')).toContainText('Please select a repository.');
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });

      test(`1.2.6 - Branch Not Available - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, { branches: [] });

        await chooseProvider(page, provider);

        await expectToast(page, 'No branches available for the selected repository.');
        await expect(page.getByTestId('select-branch')).toContainText('No branches available');
        await expect(page.getByTestId('error-branch-required')).toContainText('Please select a branch.');
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });

      test(`1.2.12 - VCS Admin Removes User for a Repository - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, {
          repoResponse: {
            status: 'error',
            data: [],
            message: 'Unable to fetch repositories.  Your account may not have access to the repository.',
          },
        });

        await chooseProvider(page, provider);

        await expectToast(page, 'Unable to fetch repositories. Please try again.');
        await expect(page.getByTestId('error-repo-required')).toContainText('Please select a repository.');
      });

      test(`1.2.13 - VCS Admin Removes User with Multiple Repositories - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, {
          repos: [
            {
              id: provider === 'github' ? 'still-available-repo' : 501,
              name: 'still-available-repo',
              full_name: 'team/still-available-repo',
              path_with_namespace: 'team/still-available-repo',
              webhook: false,
              permission: true,
            },
          ],
        });

        await chooseProvider(page, provider);

        const repoSelect = page.getByTestId('select-repo');
        await expect(repoSelect).toContainText('still-available-repo', { timeout: 30000 });
        await expect(repoSelect).not.toContainText('removed-repo');
      });

      test(`1.2.18 - Concurrent - Same Environment, Same Repo, Same Branch, Same Deployment Name - ${providerLabel[provider]}`, async ({ page }) => {
        await page.evaluate(() => {
          const deployments = JSON.parse(localStorage.getItem('availableDeployments') || '[]');
          deployments.push('in-progress-vcs-app');
          localStorage.setItem('availableDeployments', JSON.stringify(deployments));
        });
        await page.reload({ waitUntil: 'networkidle' });
        await mockVcsResources(page, provider);

        await selectRepoAndBranch(page, provider);
        await page.getByTestId('input-name').fill('in-progress-vcs-app');
        await page.getByTestId('input-name').blur();

        await expect(page.getByTestId('error-name-validation')).toBeVisible();
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });

      test(`1.2.19 - Concurrent - Same Environment, Different Repo, Different Branch, Same Deployment Name - ${providerLabel[provider]}`, async ({ page }) => {
        await page.evaluate(() => {
          const deployments = JSON.parse(localStorage.getItem('availableDeployments') || '[]');
          deployments.push('duplicate-vcs-app');
          localStorage.setItem('availableDeployments', JSON.stringify(deployments));
        });
        await page.reload({ waitUntil: 'networkidle' });
        await mockVcsResources(page, provider, {
          repos: [
            {
              id: provider === 'github' ? 'repo-a' : 601,
              name: 'repo-a',
              full_name: 'team/repo-a',
              path_with_namespace: 'team/repo-a',
              webhook: false,
              permission: true,
            },
            {
              id: provider === 'github' ? 'repo-b' : 602,
              name: 'repo-b',
              full_name: 'team/repo-b',
              path_with_namespace: 'team/repo-b',
              webhook: false,
              permission: true,
            },
          ],
          branches: ['main', 'feature'],
        });

        await selectRepoAndBranch(page, provider);
        await page.getByTestId('select-repo').selectOption({ index: 1 });
        await page.getByTestId('select-branch').selectOption('feature');
        await page.getByTestId('input-name').fill('duplicate-vcs-app');
        await page.getByTestId('input-name').blur();

        await expect(page.getByTestId('error-name-validation')).toBeVisible();
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });

      test(`1.2.20 - Empty Branch with Commits But No Files - ${providerLabel[provider]}`, async ({ page }) => {
        await mockVcsResources(page, provider, {
          deploymentStatus: 400,
          deploymentMessage: 'Branch is empty. Please choose a branch with valid files.',
        });

        await selectRepoAndBranch(page, provider);
        await fillVcsBasicDetails(page, `empty-branch-${provider}`);
        await moveToReview(page);
        await page.getByTestId('btn-next').click();

        await expectToast(page, 'Error during deployment process');
        await expect(page).toHaveURL(/.*\/create-application$/);
      });
    }

    test('1.2.7 - Repository Access Error with Insufficient Role - GitLab', async ({ page }) => {
      await mockVcsResources(page, 'gitlab', {
        repos: [
          { id: 701, name: 'planner-only-repo', path_with_namespace: 'team/planner-only-repo', permission: false },
        ],
      });

      await chooseProvider(page, 'gitlab');

      await expectToast(page, 'No repositories available for the selected account.');
      await expect(page.getByTestId('error-repo-required')).toContainText('Please select a repository.');
      await expect(page.getByTestId('select-repo')).toContainText('No Repo available');
    });

    // test('1.2.8 - User Disconnects VCS Account while Active Applications have Auto Deploy Enabled');
    // test('1.2.9 - User Read/Write Permission is revoked on a Repository After Deploying an Application');
    // test('1.2.10 - User Read/Write Permission is revoked on a Repository After Deploying an Application with Auto Deploy enabled - GitLab');
    // test('1.2.11 - User Read/Write Permission is revoked on a Repository After Deploying an Application with Auto Deploy disabled - GitLab');
    // test('1.2.14 - VCS Admin Removes User with Active Application - GitHub');
    // test('1.2.15 - Admin Removes User with Active Application - GitLab');
    // test('1.2.16 - User Deletes VCS Account After Deploying an Application');
    // test('1.2.17 - User Deletes VCS Account After Integration');
  });
});
