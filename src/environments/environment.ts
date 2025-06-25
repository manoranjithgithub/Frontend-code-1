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
    clientId: '5c4838e6bb4604f1aec916f4cd682392264ed91899d4b57c7fe26932cde5ab8c',
    redirectUri: 'https://app.dev.nimbuz.cloud',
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
  wss: 'wss://api.dev.nimbuz.cloud/job-executor',
  pricingManagement: 'https://api.dev.nimbuz.cloud/pricing-engine',
  userManagement: 'https://api.dev.nimbuz.cloud/user-management/v1/business/organisation',
  domain: 'dev.nimbuz.cloud'
};
