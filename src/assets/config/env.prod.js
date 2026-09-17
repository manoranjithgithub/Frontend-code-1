// Runtime configuration for the prod environment.
// Selected at container start by ENV=prod; loaded by index.html before the app.
window.__env = {
  production: true,
  envName: 'prod',
  cashFree: 'production',
  baseUrl: 'https://api.nimbuz.tech',
  domain: 'nimbuz.tech',
  wss: 'wss://api.nimbuz.tech/deployment',
  gitlab: {
    clientId: '36920baeac0044278f753546f3466bcc70cf5c9db3a302a794a90d36f9426962',
    redirectUri: 'https://app.nimbuz.tech/vcs/callback',
    authUrl: 'https://gitlab.com/oauth/authorize',
    tokenUrl: 'https://gitlab.com/oauth/token'
  },
  github: {
    clientId: 'Ov23liIFW74APX3INF2N',
    redirectUri: 'https://app.nimbuz.tech/vcs/callback'
  },
  bitbucket: {
    clientId: 'gvwLEMyYo9dzLimFl3ZjlzOCQX1phfho',
    redirectUri: 'https://app.nimbuz.tech/vcs/callback'
  },
  turnstileSiteKey: '0x4AAAAAAE45laOnAJPQSADG'
};
