import { test, expect, Page } from '../../../fixtures';
import { CreatedProject } from '../../../helpers/api';

/**
 * Runs against the real backend with the session from the `setup` project.
 *
 * Almost everything in this suite depends on a VCS account being OAuth-linked
 * to the project under test: the repository and branch dropdowns are filled
 * from GitHub/GitLab through the backend's /integrations/vcs/resources
 * endpoint, and several scenarios additionally need a *specific* repository
 * shape (empty branch, revoked permission, a second account) or a forced
 * server error. None of that can be arranged from a test against the shared
 * dev account, so those cases are parked as `test.fixme` with the precondition
 * they need rather than being faked with route interception.
 *
 * What does run for real: the deployment-type validation on a fresh project,
 * which genuinely has no VCS connected.
 */

type VcsProvider = 'github' | 'gitlab';

const providers: VcsProvider[] = ['github', 'gitlab'];
const providerLabel: Record<VcsProvider, string> = {
  github: 'GitHub',
  gitlab: 'GitLab',
};

/**
 * Navigates by picking this test's own project by name — `.first()` would land
 * on whatever the shared account lists first, which another spec may be
 * renaming or deleting at the time.
 */
async function openCreateApplication(page: Page, project: CreatedProject) {
  await page.goto('/projects', { waitUntil: 'domcontentloaded', timeout: 60000 });

  const projectCard = page.getByTestId('project-card').filter({ hasText: project.name });
  await expect(projectCard).toBeVisible({ timeout: 60000 });
  await projectCard.click();

  const envCard = page.getByTestId('environment-card').filter({ hasText: project.envName }).first();
  await expect(envCard).toBeVisible({ timeout: 60000 });
  await envCard.click();

  const proceedBtn = page.getByTestId('proceed-btn');
  await expect(proceedBtn).toBeEnabled({ timeout: 60000 });
  await proceedBtn.click();

  await page.waitForURL(/.*\/applications$/, { timeout: 60000 });

  const newAppBtn = page.getByTestId('btn-new-application');
  await expect(newAppBtn).toBeVisible({ timeout: 60000 });
  await newAppBtn.click();

  await page.waitForURL(/.*\/create-application$/, { timeout: 60000 });
  await expect(page.getByTestId('select-type')).toBeVisible({ timeout: 60000 });
}

async function chooseProvider(page: Page, provider: VcsProvider) {
  await page.getByTestId('select-type').click();
  await page.getByTestId(`option-type-${provider}`).click();
}

async function selectRepoAndBranch(page: Page, provider: VcsProvider) {
  await chooseProvider(page, provider);

  const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
  await expect(repoSelect).toBeVisible({ timeout: 60000 });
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

async function expectToast(page: Page, message: RegExp) {
  await expect(
    page.locator('.toast-message, .toast-title, ngx-toastr').filter({ hasText: message }).first()
  ).toBeVisible({ timeout: 30000 });
}

test.describe('VCS (Version Control System) Deployment Flow', () => {
  test.beforeEach(async ({ page, project }) => {
    test.setTimeout(120000);
    await openCreateApplication(page, project);
  });

  test.describe('1.1 - Positive Scenarios - VCS', () => {
    for (const provider of providers) {
      // Needs a connected VCS account on the test project — the OAuth callback
      // cannot be completed unattended.
      test.fixme(`1.1.1 - VCS Integration Completed - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        await expect(page).toHaveURL(/.*\/create-application/);
        await expect(page.locator('select[formcontrolname="selectedRepo"]'))
          .not.toContainText('No Repo available', { timeout: 30000 });
      });

      // Needs a second VCS account, holding different repositories, that can be
      // connected to a freshly created project.
      test.fixme(`1.1.2 - Integrate a Different VCS Account in a New Project - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
        await expect(repoSelect).not.toContainText('No Repo available', { timeout: 30000 });
        await expect(repoSelect).toHaveValue(/.+/);
      });

      // Needs the OAuth consent screen to be completed for real from the
      // project settings page.
      test.fixme(`1.1.2 - VCS Integration Completed from Project Settings Page - ${providerLabel[provider]}`, async ({ page, project }) => {
        await page.goto(`/projects/project-preferences?projectId=${project.id}`, { waitUntil: 'domcontentloaded' });
        await expect(page.getByText('Integrations')).toBeVisible({ timeout: 30000 });

        const integrationCard = page
          .locator('.border.rounded')
          .filter({ has: page.getByText(providerLabel[provider], { exact: true }) });
        await expect(integrationCard).toContainText(/not connected/i, { timeout: 30000 });

        await integrationCard.getByRole('button', { name: 'Connect' }).click();

        // ... provider consent happens here, then the app returns to
        // /applications/create-application with repositories loaded.
        await expect(page.locator('select[formcontrolname="selectedRepo"]'))
          .not.toContainText('No Repo available', { timeout: 30000 });
      });

      // Needs a connected VCS account with at least one accessible repository.
      test.fixme(`1.1.3 - Fetch Repositories from VCS - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
        await expect(repoSelect).toBeVisible({ timeout: 60000 });
        await expect(repoSelect).not.toContainText('No Repo available', { timeout: 30000 });
        expect(await repoSelect.locator('option').count()).toBeGreaterThan(0);
        await expect(repoSelect).toHaveValue(/.+/);
      });

      // Needs a connected VCS account with a repository that has branches.
      test.fixme(`1.1.4 - Fetch Branches for Selected Repository - ${providerLabel[provider]}`, async ({ page }) => {
        const { branchSelect } = await selectRepoAndBranch(page, provider);

        expect(await branchSelect.locator('option').count()).toBeGreaterThan(0);
        await expect(branchSelect).toHaveValue(/.+/);
      });

      // Needs a connected VCS account and real build infrastructure to accept
      // the deployment.
      test.fixme(`1.1.5 - Successful Application Deployment via VCS - ${providerLabel[provider]}`, async ({ page }) => {
        await selectRepoAndBranch(page, provider);
        await fillVcsBasicDetails(page, `vcs-app-${Date.now()}`);
        await moveToReview(page);
        await page.getByTestId('btn-next').click();

        await expect(page).toHaveURL(/.*\/applications$/, { timeout: 60000 });
      });

      // Needs a connected VCS account; auto-deploy also registers a webhook on
      // the repository.
      test.fixme(`1.1.6 - Auto Deploy Enabled - ${providerLabel[provider]}`, async ({ page }) => {
        await selectRepoAndBranch(page, provider);
        await page.locator('input[formcontrolname="vcsAutoDeploy"]').check();
        await fillVcsBasicDetails(page, `vcs-auto-${Date.now()}`);
        await moveToReview(page);
        await page.getByTestId('btn-next').click();

        await expect(page).toHaveURL(/.*\/applications$/, { timeout: 60000 });
      });

      // Needs two VCS accounts so the integration can be swapped and the
      // repository list observed to change.
      test.fixme(`1.1.7 - Reconnect with a Different VCS Account - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
        await expect(repoSelect).toHaveValue(/.+/, { timeout: 30000 });
      });

      // Needs a connected VCS account and a real deployment to already exist
      // under the same name in the same environment.
      test.fixme(`1.1.8 - Concurrent - Same Environment, Same Repo, Same Branch, Same Application Name - ${providerLabel[provider]}`, async ({ page }) => {
        await selectRepoAndBranch(page, provider);
        await fillVcsBasicDetails(page, 'same-vcs-app');
        await moveToReview(page);
        await page.getByTestId('btn-next').click();

        await expect(page).toHaveURL(/.*\/applications$/, { timeout: 60000 });
      });

      // Needs a connected VCS account plus an existing deployment whose name
      // the duplicate-name validator can trip on.
      test.fixme(`1.1.9 - Concurrent - Same Environment, Different Repo, Different Branch, Same Deployment Name - ${providerLabel[provider]}`, async ({ page }) => {
        await selectRepoAndBranch(page, provider);

        const nameInput = page.locator('input[formcontrolname="name"]');
        await nameInput.fill('existing-app-name');
        await nameInput.blur();

        await expect(page.getByTestId('error-name-validation')).toBeVisible();
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });
    }

    // Needs a connected GitLab account where the user has Developer access to
    // one project and no access to another.
    test.fixme('1.1.10 - Repository with Developer Access - GitLab', async ({ page }) => {
      await chooseProvider(page, 'gitlab');

      const repoSelect = page.locator('select[formcontrolname="selectedRepo"]');
      await expect(repoSelect).toHaveValue(/.+/, { timeout: 30000 });
    });

    test('1.1.11 - Redeploy is unavailable on a project with no applications', async ({ page }) => {
      // A freshly created project has no deployments, so the grid renders
      // empty and no redeploy action is offered.
      await page.goto('/applications', { waitUntil: 'domcontentloaded', timeout: 60000 });

      await expect(page.getByTestId('ag-grid-table')).toBeVisible({ timeout: 60000 });
      await expect(page.getByTestId('deployment-action-redeploy')).toHaveCount(0);
    });
  });

  test.describe('1.2 - Negative Scenarios - VCS', () => {
    test('1.2.1 - VCS Not Selected', async ({ page }) => {
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-type-required')).toBeVisible();
      await expect(page.getByTestId('error-type-required')).toContainText(/please select a deployment type/i);
      await expect(page).toHaveURL(/.*\/create-application$/);
    });

    test('1.2.2 - Deployment type dropdown is clicked but does not choose the option', async ({ page }) => {
      await page.getByTestId('select-type').click();
      await page.keyboard.press('Escape');
      await page.getByTestId('btn-next').click();

      await expect(page.getByTestId('error-type-required')).toBeVisible();
      await expect(page.getByTestId('error-type-required')).toContainText(/please select a deployment type/i);
      await expect(page).toHaveURL(/.*\/create-application$/);
    });

    for (const provider of providers) {
      /**
       * This one is genuinely real: the `project` fixture creates a brand new
       * project, which by definition has no VCS integration, so landing on the
       * create-application page with a provider in the query string must leave
       * the type unselected and the repo/branch controls hidden.
       */
      test(`1.2.3 - VCS is selected but not integrated - ${providerLabel[provider]}`, async ({ page }) => {
        await page.goto(`/applications/create-application?provider=${provider}`, { waitUntil: 'domcontentloaded' });

        await expect(page.getByTestId('select-type')).toContainText(/choose a type to continue/i, { timeout: 30000 });
        await expect(page.getByTestId('select-repo')).toBeHidden();
        await expect(page.getByTestId('select-branch')).toBeHidden();

        await page.getByTestId('btn-next').click();
        await expect(page.getByTestId('error-type-required')).toBeVisible();
      });

      // Needs the repositories endpoint to fail — a server-side fault that
      // cannot be provoked from the client.
      test.fixme(`1.2.4 - Failed Repository Load - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        await expectToast(page, /unable to fetch repositories/i);
        await expect(page.getByTestId('error-repo-required')).toContainText(/please select a repository/i);
      });

      // Needs the branches endpoint to fail — same reason as 1.2.4 above.
      test.fixme(`1.2.4 - Failed Branch Load - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        await expectToast(page, /unable to fetch repositories/i);
        await expect(page.getByTestId('error-branch-required')).toContainText(/please select a branch/i);
      });

      // Needs a connected VCS account that owns zero repositories.
      test.fixme(`1.2.5 - Repository Not Available - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        await expectToast(page, /no repositories available/i);
        await expect(page.getByTestId('select-repo')).toContainText('No Repo available');
        await expect(page.getByTestId('error-repo-required')).toContainText(/please select a repository/i);
      });

      // Needs a connected VCS account with a repository that has no branches.
      test.fixme(`1.2.6 - Branch Not Available - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        await expectToast(page, /no branches available/i);
        await expect(page.getByTestId('select-branch')).toContainText('No branches available');
        await expect(page.getByTestId('error-branch-required')).toContainText(/please select a branch/i);
      });

      // Needs a VCS admin to revoke the test user's access to a repository
      // mid-run.
      test.fixme(`1.2.12 - VCS Admin Removes User for a Repository - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        await expectToast(page, /unable to fetch repositories/i);
        await expect(page.getByTestId('error-repo-required')).toContainText(/please select a repository/i);
      });

      // Needs a VCS admin to revoke access to one of several repositories so
      // the list is observed to shrink.
      test.fixme(`1.2.13 - VCS Admin Removes User with Multiple Repositories - ${providerLabel[provider]}`, async ({ page }) => {
        await chooseProvider(page, provider);

        const repoSelect = page.getByTestId('select-repo');
        await expect(repoSelect).toHaveValue(/.+/, { timeout: 30000 });
        await expect(repoSelect).not.toContainText('removed-repo');
      });

      // Needs a connected VCS account plus a real in-progress deployment with
      // the same name in the same environment.
      test.fixme(`1.2.18 - Concurrent - Same Environment, Same Repo, Same Branch, Same Deployment Name - ${providerLabel[provider]}`, async ({ page }) => {
        await selectRepoAndBranch(page, provider);
        await page.getByTestId('input-name').fill('in-progress-vcs-app');
        await page.getByTestId('input-name').blur();

        await expect(page.getByTestId('error-name-validation')).toBeVisible();
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });

      // Needs a connected VCS account with at least two repositories plus an
      // existing deployment to collide with.
      test.fixme(`1.2.19 - Concurrent - Same Environment, Different Repo, Different Branch, Same Deployment Name - ${providerLabel[provider]}`, async ({ page }) => {
        await selectRepoAndBranch(page, provider);
        await page.getByTestId('select-repo').selectOption({ index: 1 });
        await page.getByTestId('select-branch').selectOption({ index: 1 });
        await page.getByTestId('input-name').fill('duplicate-vcs-app');
        await page.getByTestId('input-name').blur();

        await expect(page.getByTestId('error-name-validation')).toBeVisible();
        await page.getByTestId('btn-next').click();
        await expect(page).toHaveURL(/.*\/create-application$/);
      });

      // Needs a connected VCS account with a branch that has commits but no
      // files, so the backend rejects the deployment.
      test.fixme(`1.2.20 - Empty Branch with Commits But No Files - ${providerLabel[provider]}`, async ({ page }) => {
        await selectRepoAndBranch(page, provider);
        await fillVcsBasicDetails(page, `empty-branch-${provider}`);
        await moveToReview(page);
        await page.getByTestId('btn-next').click();

        await expectToast(page, /error during deployment process/i);
        await expect(page).toHaveURL(/.*\/create-application$/);
      });
    }

    // Needs a connected GitLab account whose only project grants the test user
    // the Planner role, which carries no repository access.
    test.fixme('1.2.7 - Repository Access Error with Insufficient Role - GitLab', async ({ page }) => {
      await chooseProvider(page, 'gitlab');

      await expectToast(page, /no repositories available/i);
      await expect(page.getByTestId('error-repo-required')).toContainText(/please select a repository/i);
      await expect(page.getByTestId('select-repo')).toContainText('No Repo available');
    });

    // 1.2.8 - 1.2.11 and 1.2.14 - 1.2.17 all require a VCS admin or the repo
    // owner to change access out of band while an application is live. They
    // were never implemented and cannot be automated from the portal alone.
  });
});
