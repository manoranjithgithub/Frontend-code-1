// Runtime configuration for the dev environment.
// Selected at container start by ENV=dev; loaded by index.html before the app.
window.__env = {
  production: false,
  envName: 'dev',
  cashFree: 'sandbox',
  baseUrl: 'https://api.dev.nimbuz.tech',
  domain: 'dev.nimbuz.tech',
  wss: 'wss://api.dev.nimbuz.tech/deployment',
  gitlab: {
    clientId: '3a8091146b8916dd68b95b0d89dfda4992d8fa10dfc436a97e591e1b82bbd30a',
    redirectUri: 'https://app.dev.nimbuz.tech/vcs/callback',
    authUrl: 'https://gitlab.com/oauth/authorize',
    tokenUrl: 'https://gitlab.com/oauth/token'
  },
  github: {
    clientId: 'Ov23lizhCMt2Ih4SgeyJ',
    redirectUri: 'https://app.dev.nimbuz.tech/vcs/callback'
  },
  bitbucket: {
    clientId: 'elK7ZGt7kdGXpoVYBQY9AXvA6m7pQksR',
    redirectUri: 'https://app.dev.nimbuz.tech/vcs/callback'
  },
  turnstileSiteKey: '0x4AAAAAAE45laOnAJPQSADG'
};
