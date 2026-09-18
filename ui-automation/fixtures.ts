import { test as base, APIRequestContext } from '@playwright/test';
import {
  CreatedProject,
  ProjectEnvContext,
  createApiContext,
  createProject,
  deleteEnvironment,
  deleteProject,
  getOrCreateProjectAndEnvironment,
  listProjects,
} from './helpers/api';

type Fixtures = {
  /** Authenticated API client, for seeding and tearing down real test data. */
  api: APIRequestContext;

  /** A real project that exists for the duration of one test, then is removed. */
  project: CreatedProject;

  /** Project and Environment context that reuses existing resources when available. */
  projectContext: ProjectEnvContext;

  /**
   * Register the name of a project the test creates through the UI so it is
   * deleted afterwards. Without this a failing create-project run leaves
   * debris behind that the next run then trips over.
   */
  trackProject: (name: string) => void;
};

export const test = base.extend<Fixtures>({
  api: async ({}, use) => {
    const api = await createApiContext();
    await use(api);
    await api.dispose();
  },

  project: async ({ api }, use) => {
    const project = await createProject(api);
    await use(project);
    await deleteProject(api, project.id);
  },

  projectContext: async ({ api }, use) => {
    const ctx = await getOrCreateProjectAndEnvironment(api);
    await use(ctx);

    // Teardown rule: delete only if created by current test
    if (ctx.isProjectCreatedByTest) {
      await deleteProject(api, ctx.project.id);
    } else if (ctx.isEnvCreatedByTest && ctx.environment.id) {
      await deleteEnvironment(api, ctx.environment.id);
    }
  },

  trackProject: async ({ api }, use) => {
    const names = new Set<string>();

    await use((name: string) => {
      names.add(name);
    });

    if (names.size === 0) return;

    // Resolve names to ids once, after the test, because the UI never exposes
    // the id. Teardown is best effort — see deleteProject.
    try {
      for (const project of await listProjects(api)) {
        if (names.has(project.name)) {
          await deleteProject(api, project.id);
        }
      }
    } catch (error) {
      console.warn('[cleanup] could not enumerate projects for teardown:', error);
    }
  },
});

export { expect } from '@playwright/test';
export type { Page, Locator, APIRequestContext } from '@playwright/test';

