/// <reference types="node" />

import { APIRequestContext, request } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { apiBaseURL, STORAGE_STATE } from '../env';

/**
 * Test data is created and torn down through the real API rather than by
 * driving the UI. The UI path is what the specs are there to assert on; using
 * it for setup as well makes a failure in one screen cascade into unrelated
 * suites, and makes cleanup unreliable when a test fails midway.
 */

/** Pulls the bearer token out of the session that auth.setup.ts wrote. */
function accessToken(): string {
  let state: { origins?: { localStorage?: { name: string; value: string }[] }[] };

  try {
    state = JSON.parse(readFileSync(STORAGE_STATE, 'utf8'));
  } catch {
    throw new Error(
      `Could not read ${STORAGE_STATE}. The "setup" project should have created it — ` +
        `run the suite through playwright.config.ts rather than calling this directly.`
    );
  }

  for (const origin of state.origins ?? []) {
    const token = (origin.localStorage ?? []).find((i) => i.name === 'accessToken');
    if (token?.value) return token.value;
  }

  throw new Error(`No accessToken found in ${STORAGE_STATE} — the login did not persist a session.`);
}

export async function createApiContext(): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: apiBaseURL,
    ignoreHTTPSErrors: true,
    extraHTTPHeaders: {
      Authorization: `Bearer ${accessToken()}`,
      'Content-Type': 'application/json',
    },
  });
}

/**
 * Names must not collide across parallel shards, reruns, or leftovers from a
 * previous failed run, and the project name rules allow only alphanumerics and
 * hyphens.
 */
export function uniqueName(prefix: string): string {
  const stamp = Date.now().toString(36);
  const salt = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${stamp}-${salt}`;
}

export interface CreatedProject {
  id: string;
  name: string;
  envName: string;
  environmentId?: string;
}

async function unwrap(response: { ok(): boolean; status(): number; text(): Promise<string> }, action: string) {
  const body = await response.text();

  if (!response.ok()) {
    throw new Error(`${action} failed with ${response.status()}: ${body}`);
  }

  return body ? JSON.parse(body) : {};
}

export async function createProject(
  api: APIRequestContext,
  options: { name?: string; description?: string; envName?: string; region?: string } = {}
): Promise<CreatedProject> {
  const name = options.name ?? uniqueName('ui-automation-project');
  const envName = options.envName ?? 'default';

  const response = await api.post('/project/v1/projects/', {
    data: {
      name,
      description: options.description ?? 'Created by the Playwright UI automation suite',
      envName,
      region: options.region ?? 'ap-south-1',
    },
  });

  const body = await unwrap(response, `Creating project "${name}"`);
  const data = body?.data ?? {};

  return {
    id: data.id,
    name: data.name ?? name,
    envName: data.envName ?? envName,
    environmentId: data.environment?.id,
  };
}

/**
 * Best-effort: teardown must never be the reason a run goes red, and a project
 * the test already deleted is a success from cleanup's point of view.
 */
export async function deleteProject(api: APIRequestContext, projectId: string): Promise<void> {
  if (!projectId) return;

  try {
    await api.delete(`/project/v1/projects/${projectId}`);
  } catch (error) {
    console.warn(`[cleanup] could not delete project ${projectId}:`, error);
  }
}

export async function listProjects(api: APIRequestContext) {
  const response = await api.get('/project/v1/projects');
  const body = await unwrap(response, 'Listing projects');

  return (body?.data ?? []) as { id: string; name: string }[];
}

export async function createEnvironment(
  api: APIRequestContext,
  options: { projectId: string; name?: string; region?: string }
): Promise<{ id: string; name: string }> {
  const name = options.name ?? uniqueName('ui-automation-env');

  const response = await api.post('/project/v1/environments', {
    data: {
      projectId: options.projectId,
      name,
      region: options.region ?? 'ap-south-1',
    },
  });

  const body = await unwrap(response, `Creating environment "${name}"`);

  return { id: body?.data?.id, name: body?.data?.name ?? name };
}

export async function deleteEnvironment(api: APIRequestContext, environmentId: string): Promise<void> {
  if (!environmentId) return;

  try {
    await api.delete(`/project/v1/environments?id=${environmentId}`);
  } catch (error) {
    console.warn(`[cleanup] could not delete environment ${environmentId}:`, error);
  }
}

export async function listEnvironments(api: APIRequestContext, projectId: string) {
  const response = await api.get(`/project/v1/environments?projectId=${projectId}`);
  const body = await unwrap(response, `Listing environments for project ${projectId}`);

  return (body?.data ?? []) as { id: string; name: string }[];
}

export async function listDeployments(api: APIRequestContext, environmentId: string) {
  try {
    const response = await api.get(`/deployment/v1/deployments?environmentId=${environmentId}`);
    if (!response.ok()) {
      return [];
    }
    const body = await response.json();
    return (body?.data ?? []) as { id: string; name: string }[];
  } catch {
    return [];
  }
}


export async function deleteDeploymentApi(
  api: APIRequestContext,
  deploymentId: string,
  projectId: string,
  environmentId: string
): Promise<void> {
  if (!deploymentId) return;

  try {
    await api.delete(
      `/deployment/v1/deployments?deploymentId=${deploymentId}&environmentId=${environmentId}&projectId=${projectId}`
    );
  } catch (error) {
    console.warn(`[cleanup] could not delete deployment ${deploymentId}:`, error);
  }
}

export interface ProjectEnvContext {
  project: { id: string; name: string; envName: string; environmentId?: string };
  environment: { id: string; name: string };
  isProjectCreatedByTest: boolean;
  isEnvCreatedByTest: boolean;
}

/**
  Reuse existing Project and Environment if available.
  If Project exists -> Reuse existing Project
  If Project does not exist -> Create Project
  If Environment exists -> Reuse existing Environment
  If Environment does not exist -> Create Environment
 */
export async function getOrCreateProjectAndEnvironment(api: APIRequestContext): Promise<ProjectEnvContext> {
  const projects = await listProjects(api);

  if (projects.length > 0) {
    const existingProject = projects[0];
    const environments = await listEnvironments(api, existingProject.id);

    if (environments.length > 0) {
      const existingEnv = environments[0];
      return {
        project: {
          id: existingProject.id,
          name: existingProject.name,
          envName: existingEnv.name,
          environmentId: existingEnv.id,
        },
        environment: existingEnv,
        isProjectCreatedByTest: false,
        isEnvCreatedByTest: false,
      };
    } else {
      const newEnv = await createEnvironment(api, { projectId: existingProject.id });
      return {
        project: {
          id: existingProject.id,
          name: existingProject.name,
          envName: newEnv.name,
          environmentId: newEnv.id,
        },
        environment: newEnv,
        isProjectCreatedByTest: false,
        isEnvCreatedByTest: true,
      };
    }
  }

  const createdProject = await createProject(api);
  let envId = createdProject.environmentId;
  let envName = createdProject.envName;

  if (!envId) {
    const envs = await listEnvironments(api, createdProject.id);
    if (envs.length > 0) {
      envId = envs[0].id;
      envName = envs[0].name;
    }
  }

  return {
    project: createdProject,
    environment: { id: envId || '', name: envName },
    isProjectCreatedByTest: true,
    isEnvCreatedByTest: true,
  };
}

