import {
  RuntimeEnvConfig,
  resolveRuntimeEnvironment,
} from './environment.factory';

/**
 * Fallback profile, used when assets/config/env.js has not been loaded
 * (`ng serve`, unit tests). In a container the values below are overridden by
 * window.__env, which the entrypoint picks based on $ENV.
 *
 * Per-environment values are maintained in src/assets/config/env.*.js — keep
 * this in sync with env.dev.js.
 */
const fallback: RuntimeEnvConfig = {
  production: false,
  envName: 'dev',
  cashFree: 'sandbox',
  baseUrl: 'https://api.dev.nimbuz.tech',
  domain: 'dev.nimbuz.tech',
  wss: 'wss://api.dev.nimbuz.tech/deployment',
  gitlab: {
    clientId:
      '3a8091146b8916dd68b95b0d89dfda4992d8fa10dfc436a97e591e1b82bbd30a',
    redirectUri: 'https://app.dev.nimbuz.tech/vcs/callback',
    authUrl: 'https://gitlab.com/oauth/authorize',
    tokenUrl: 'https://gitlab.com/oauth/token',
  },
  github: {
    clientId: 'Ov23lizhCMt2Ih4SgeyJ',
    redirectUri: 'https://app.dev.nimbuz.tech/vcs/callback',
  },
  bitbucket: {
    clientId: 'elK7ZGt7kdGXpoVYBQY9AXvA6m7pQksR',
    redirectUri: 'https://app.dev.nimbuz.tech/vcs/callback',
  },
  turnstileSiteKey: '0x4AAAAAAE45laOnAJPQSADG',
};

export const environment = resolveRuntimeEnvironment(fallback);
