export const environment = {
  production: false,
  auth: {
    baseAuthUrl: 'https://auth.dev.nimbuz.cloud',
  },

  casdoorConfig: {
    serverUrl: 'https://auth.dev.nimbuz.cloud',
    clientId: 'nimbuz',
    appName: 'nimbuz',
    organizationName: 'nimbuz',
    redirectPath: '/'
  },
  gitlab: {
    clientId: '3a8091146b8916dd68b95b0d89dfda4992d8fa10dfc436a97e591e1b82bbd30a',
    redirectUri: 'https://app.dev.nimbuz.cloud/vcs/callback',
    authUrl: 'https://gitlab.com/oauth/authorize',
    tokenUrl: 'https://gitlab.com/oauth/token',
  },
  github: {
    clientId: 'Ov23lizhCMt2Ih4SgeyJ',
    redirectUri: 'https://app.dev.nimbuz.cloud/vcs/callback',
    authUrl: 'https://gitlab.com/oauth/authorize',
    tokenUrl: 'https://gitlab.com/oauth/token',
  },

  apiUrl: 'https://api.dev.nimbuz.cloud/core/v1/environments',
  legacyUrl: 'https://api.dev.nimbuz.cloud/core/v1',
  loginUrl: 'https://api.dev.nimbuz.cloud',
  projectsApiUrl: 'https://api.dev.nimbuz.cloud/project-management/v1/projects',
  projectsBaseUrl: 'https://api.dev.nimbuz.cloud/project-management/v1',
  jobExecutorBaseUrl: 'https://api.dev.nimbuz.cloud/job-executor/v1',
  usermanagementApiUrl: 'https://api.dev.nimbuz.cloud/user-management/v1/users/user',
  usermanagementBaseUrl: 'https://api.dev.nimbuz.cloud/user-management/v1',
  deploymentManagement: 'https://api.dev.nimbuz.cloud/deployment-management/v1',
  wss: 'wss://api.dev.nimbuz.cloud/deployment-management',
  pricingManagement: 'https://api.dev.nimbuz.cloud/pricing-engine',
  userManagement: 'https://api.dev.nimbuz.cloud/user-management/v1/business/organisation',
  logServiceUrl: 'https://api.dev.nimbuz.cloud/nimbuz-logs-be',
  domain: 'dev.nimbuz.cloud'
};
