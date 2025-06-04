export const environment = {
  production: true,
  apiUrl: 'https://api.prod.nimbuz.cloud/core/v1/environments',
  legacyUrl: 'https://api.prod.nimbuz.cloud/core/v1',
  loginUrl: 'https://api.prod.nimbuz.cloud/core/login',
  projectsApiUrl: 'https://api.prod.nimbuz.cloud/project-management/v1/projects',
  projectsBaseUrl: 'https://api.prod.nimbuz.cloud/project-management/v1',
  usermanagementApiUrl: 'https://api.dev.nimbuz.cloud/user-management/v1/users/user',
  usermanagementBaseUrl: 'https://api.dev.nimbuz.cloud/user-management/v1',
  deploymentManagement: 'https://api.dev.nimbuz.cloud/deployment-management/v1',
  jobExecutorBaseUrl: 'https://api.dev.nimbuz.cloud/job-executor/v1',

  gitlab: {
    clientId: '66d8ed03ba256e0c95fb4c2384f5be16737636ca54c78446d427b3bd985bf884',
    redirectUri: 'http://localhost:4200/dashboard',
    authUrl: 'https://gitlab.com/oauth/authorize',
    tokenUrl: 'https://gitlab.com/oauth/token',
  },
  wss: 'wss://api.dev.nimbuz.cloud/job-executor',
  pricingManagement: 'http://pricing-engine-sme.nimbuz.dev',
  userManagement: 'https://api.dev.nimbuz.cloud/user-management/v1/business/organisation',

};
