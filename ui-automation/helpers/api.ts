/// <reference types="node" />

import { APIRequestContext, request } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { apiBaseURL, SHARED_PROJECT_STATE, STORAGE_STATE } from '../env';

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

/** Reads back the project/environment project-env.setup.ts resolved once for the run. */
export function readSharedProject(): CreatedProject {
  try {
    return JSON.parse(readFileSync(SHARED_PROJECT_STATE, 'utf8'));
  } catch {
    throw new Error(
      `Could not read ${SHARED_PROJECT_STATE}. The "project-setup" project should have created it — ` +
        `run the suite through playwright.config.ts rather than calling this directly.`
    );
  }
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

/**
 * Finds a project by exact name rather than assuming an id, since the UI
 * never exposes one and names are the only stable handle a caller can supply
 * ahead of time.
 */
export async function findProjectByName(
  api: APIRequestContext,
  name: string
): Promise<{ id: string; name: string } | undefined> {
  const projects = await listProjects(api);
  return projects.find((project) => project.name === name);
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
