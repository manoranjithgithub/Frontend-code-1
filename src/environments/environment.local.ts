import { RuntimeEnvConfig, createEnvironment } from './environment.factory';

/**
 * Static profile for `npm run local` (ng serve --configuration=local).
 * Unlike environment.ts this ignores window.__env: local development always
 * needs the localhost OAuth redirect URIs.
 */
const local: RuntimeEnvConfig = {
  production: false,
  envName: 'dev',
  cashFree: 'sandbox',
  baseUrl: 'https://api.dev.nimbuz.tech',
  domain: 'dev.nimbuz.tech',
  wss: 'wss://api.dev.nimbuz.tech/job-executor',
  gitlab: {
    clientId:
      '66d8ed03ba256e0c95fb4c2384f5be16737636ca54c78446d427b3bd985bf884',
    redirectUri: 'http://localhost:4200/dashboard',
    authUrl: 'https://gitlab.com/oauth/authorize',
    tokenUrl: 'https://gitlab.com/oauth/token',
  },
  github: {
    clientId: 'Ov23lizhCMt2Ih4SgeyJ',
    redirectUri: 'http://localhost:4200/vcs/callback',
  },
  bitbucket: {
    clientId: 'elK7ZGt7kdGXpoVYBQY9AXvA6m7pQksR',
    redirectUri: 'http://localhost:4200/vcs/callback',
  },
  turnstileSiteKey: '0x4AAAAAAE45laOnAJPQSADG',
};

export const environment = createEnvironment(local);
