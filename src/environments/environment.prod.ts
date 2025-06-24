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
    clientId: '66d8ed03ba256e0c95fb4c2384f5be16737636ca54c78446d427b3bd985bf884',
    redirectUri: 'http://localhost:4200/dashboard',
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
  wss: 'wss://api.nimbuz.cloud/job-executor',
  pricingManagement: 'https://api.nimbuz.cloud/pricing-engine',
  userManagement: 'https://api.nimbuz.cloud/user-management/v1/business/organisation',
domain: 'nimbuz.cloud'
};
