/**
 * Runtime environment configuration.
 *
 * The application is built ONCE (production build) and configured at container
 * start time: `docker-entrypoint.d/40-nimbuz-env.sh` copies the profile matching
 * $ENV (src/assets/config/env.<env>.js) over assets/config/env.js, which
 * index.html loads synchronously before the app bundle and which sets
 * `window.__env`.
 *
 * Only the primitive, per-environment values live in those profiles. Every
 * derived service URL is computed here so a new backend route needs to be added
 * in exactly one place.
 */

/** The raw, per-environment values supplied by assets/config/env.js. */
export interface RuntimeEnvConfig {
  production: boolean;
  envName: string;
  /** Cashfree mode: 'sandbox' | 'production'. */
  cashFree: string;
  /** Root of the API gateway, no trailing slash. */
  baseUrl: string;
  domain: string;
  wss: string;
  gitlab: {
    clientId: string;
    redirectUri: string;
    authUrl: string;
    tokenUrl: string;
  };
  github: {
    clientId: string;
    redirectUri: string;
  };
  bitbucket: {
    clientId: string;
    redirectUri: string;
  };
  /** Cloudflare Turnstile site key used on the signup/register form. */
  turnstileSiteKey: string;
}

export type AppEnvironment = RuntimeEnvConfig & {
  projectsApiUrl: string;
  projectsBaseUrl: string;
  usermanagementApiUrl: string;
  usermanagementBaseUrl: string;
  deploymentManagement: string;
  jobExecutorBaseUrl: string;
  pricingManagement: string;
  userManagement: string;
  logServiceUrl: string;
  metricsUrl: string;
  llmGatewayBaseUrl: string;
};

declare global {
  interface Window {
    __env?: Partial<RuntimeEnvConfig>;
  }
}

/** Expands a raw profile into the full environment object used by the app. */
export function createEnvironment(config: RuntimeEnvConfig): AppEnvironment {
  const base = config.baseUrl.replace(/\/+$/, '');

  return {
    ...config,
    baseUrl: base,
    projectsApiUrl: `${base}/project/v1/projects`,
    projectsBaseUrl: `${base}/project/v1`,
    usermanagementApiUrl: `${base}/user/v1/user`,
    usermanagementBaseUrl: `${base}/user/v1`,
    deploymentManagement: `${base}/deployment/v1`,
    jobExecutorBaseUrl: `${base}/job-executor/v1`,
    pricingManagement: `${base}/pricing/v1`,
    userManagement: `${base}/user/v1/business/organisation`,
    logServiceUrl: `${base}/logs`,
    metricsUrl: `${base}/metrics/v1`,
    llmGatewayBaseUrl: `${base}/llmgateway/v1`,
  };
}

/**
 * Reads window.__env, falling back to the supplied defaults key by key so a
 * partial or missing env.js (e.g. during `ng test`) still yields a usable
 * config instead of crashing at bootstrap.
 */
export function resolveRuntimeEnvironment(
  defaults: RuntimeEnvConfig
): AppEnvironment {
  const runtime: Partial<RuntimeEnvConfig> =
    (typeof window !== 'undefined' && window.__env) || {};

  return createEnvironment({
    ...defaults,
    ...runtime,
    gitlab: { ...defaults.gitlab, ...(runtime.gitlab ?? {}) },
    github: { ...defaults.github, ...(runtime.github ?? {}) },
    bitbucket: { ...defaults.bitbucket, ...(runtime.bitbucket ?? {}) },
  });
}
