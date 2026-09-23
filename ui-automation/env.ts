/// <reference types="node" />

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as dotenv from 'dotenv';

// Credentials live outside the repo. .env.ui-automation is git-ignored; CI
// supplies the same variables from its secret store.
dotenv.config({ path: resolve(__dirname, '.env.ui-automation') });

export type TestEnv = 'dev' | 'prod';

export const TEST_ENV: TestEnv =
  process.env.TEST_ENV === 'prod' ? 'prod' : 'dev';

/**
 * Where auth.setup.ts writes the signed-in session for the rest of the suite.
 * Absolute on purpose: this is read both by the config and by helpers/api.ts,
 * and it must resolve the same way no matter which directory the run is
 * started from.
 */
export const STORAGE_STATE = resolve(__dirname, '.auth/user.json');

/**
 * Where project-env.setup.ts records the shared project/environment it found
 * or created, so specs can reuse the same one instead of creating their own.
 */
export const SHARED_PROJECT_STATE = resolve(__dirname, '.auth/shared-project.json');

/** Fixed name the shared project/environment is looked up and created under. */
export const SHARED_PROJECT_NAME = 'ui-automation-shared-project';
export const SHARED_ENV_NAME = 'ui-automation-shared-env';

/**
 * The app is built once and configured at container start from
 * src/assets/config/env.<env>.js, so those files are the single source of truth
 * for per-environment values. Read the domain straight out of the profile
 * rather than keeping a second copy here that can silently drift.
 */
function readProfileValue(env: TestEnv, key: string): string {
  const file = resolve(__dirname, `../src/assets/config/env.${env}.js`);
  const match = readFileSync(file, 'utf8').match(
    new RegExp(`${key}:\\s*'([^']+)'`)
  );

  if (!match) {
    throw new Error(`Could not read "${key}" from ${file}`);
  }

  return match[1];
}

export const domain = readProfileValue(TEST_ENV, 'domain');

/**
 * Override with UI_AUTOMATION_BASE_URL to point the suite at a preview
 * deployment or a local build.
 */
export const baseURL = process.env.UI_AUTOMATION_BASE_URL ?? `https://app.${domain}`;

/** API gateway root, used by the helpers that seed and clean up test data. */
export const apiBaseURL =
  process.env.UI_AUTOMATION_API_BASE_URL ?? readProfileValue(TEST_ENV, 'baseUrl');

function required(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(
      `Missing ${name}. The suite signs in for real, so it needs credentials. ` +
        `Set ${name} in your environment or in ` +
        `ui-automation/.env.ui-automation. ` +
        `See ui-automation/README.md.`
    );
  }

  return value;
}

/**
 * Read lazily via getters: merely loading playwright.config.ts (as `--list` or
 * an IDE extension does) should not fail for want of credentials — only an
 * actual login attempt should.
 */
export const credentials = {
  get username(): string {
    return required('UI_AUTOMATION_USERNAME');
  },
  get password(): string {
    return required('UI_AUTOMATION_PASSWORD');
  },
};

export const githubCredentials = {
  get username(): string {
    return required('UI_AUTOMATION_GITHUB_USERNAME');
  },
  get password(): string {
    return required('UI_AUTOMATION_GITHUB_PASSWORD');
  },
};
