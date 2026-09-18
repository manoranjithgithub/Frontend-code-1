import {
  createApiContext,
  deleteEnvironment,
  deleteProject,
  readSharedProject,
} from './helpers/api';

/** Runs automatically after the complete Playwright run. */
export default async function globalTeardown(): Promise<void> {
  let sharedProject;

  try {
    sharedProject = readSharedProject();
  } catch {
    console.warn('[cleanup] shared project state was not found; nothing to delete');
    return;
  }

  const api = await createApiContext();

  try {
    await deleteEnvironment(api, sharedProject.environmentId ?? '');
    await deleteProject(api, sharedProject.id);
    console.log('[cleanup] project cleanup finished');
  } finally {
    await api.dispose();
  }
}
