export const environment = {
  production: true,
  auth: {
    baseAuthUrl: 'https://auth.nimbuz.cloud',
  },

  casdoorConfig: {
    serverUrl: 'https://auth.nimbuz.cloud',
    clientId: 'nimbuz',
    appName: 'nimbuz',
    organizationName: 'nimbuz',
    redirectPath: '/'
  },

  gitlab: {
    clientId: '36920baeac0044278f753546f3466bcc70cf5c9db3a302a794a90d36f9426962',
    redirectUri: 'https://app.nimbuz.cloud/vcs/callback',
    authUrl: 'https://gitlab.com/oauth/authorize',
    tokenUrl: 'https://gitlab.com/oauth/token',
  },
  github: {
    clientId: 'Ov23liIFW74APX3INF2N',
    redirectUri: 'https://app.nimbuz.cloud/vcs/callback',
    authUrl: 'https://gitlab.com/oauth/authorize',
    tokenUrl: 'https://gitlab.com/oauth/token',
  },

  apiUrl: 'https://api.nimbuz.cloud/core/v1/environments',
  legacyUrl: 'https://api.nimbuz.cloud/core/v1',
  loginUrl: 'https://api.nimbuz.cloud',
  projectsApiUrl: 'https://api.nimbuz.cloud/project-management/v1/projects',
  projectsBaseUrl: 'https://api.nimbuz.cloud/project-management/v1',
  usermanagementApiUrl: 'https://api.nimbuz.cloud/user-management',
  usermanagementBaseUrl: 'https://api.nimbuz.cloud/user-management/v1',
  deploymentManagement: 'https://api.nimbuz.cloud/deployment-management/v1',
  jobExecutorBaseUrl: 'https://api.nimbuz.cloud/job-executor/v1',
  wss: 'wss://api.nimbuz.cloud/deployment-management',
  pricingManagement: 'https://api.nimbuz.cloud/pricing-engine',
  userManagement: 'https://api.nimbuz.cloud/user-management/v1/business/organisation',
  logServiceUrl: 'https://api.dev.nimbuz.cloud/nimbuz-logs-be',
  domain: 'nimbuz.cloud'
};
