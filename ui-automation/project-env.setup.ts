import { test as setup } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { SHARED_ENV_NAME, SHARED_PROJECT_NAME, SHARED_PROJECT_STATE } from './env';
import {
  createApiContext,
  createEnvironment,
  findProjectByName,
  listEnvironments,
  createProject,
} from './helpers/api';

/**
 * Runs once per suite, after auth.setup.ts (it needs the token that writes),
 * and hands specs a single long-lived project/environment instead of each one
 * creating and deleting its own. Reuse is by fixed name: if
 * SHARED_PROJECT_NAME already exists, its id (and environment id) are read
 * back and written to SHARED_PROJECT_STATE; otherwise both are created here.
 *
 * Deliberately never deletes anything — teardown for this shared project is a
 * separate concern to be added later, not something a setup step should do.
 */
setup('ensure shared project and environment', async () => {
  const api = await createApiContext();

  try {
    let project = await findProjectByName(api, SHARED_PROJECT_NAME);

    if (!project) {
      project = await createProject(api, { name: SHARED_PROJECT_NAME, envName: SHARED_ENV_NAME });
    }

    let environments = await listEnvironments(api, project.id);

    if (!environments.some((env) => env.name === SHARED_ENV_NAME)) {
      await createEnvironment(api, { projectId: project.id, name: SHARED_ENV_NAME });
      environments = await listEnvironments(api, project.id);
    }

    const environment = environments.find((env) => env.name === SHARED_ENV_NAME) ?? environments[0];

    writeFileSync(
      SHARED_PROJECT_STATE,
      JSON.stringify(
        {
          id: project.id,
          name: project.name,
          envName: environment?.name ?? SHARED_ENV_NAME,
          environmentId: environment?.id,
        },
        null,
        2
      )
    );
  } finally {
    await api.dispose();
  }
});
