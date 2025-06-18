export const RESOURCES = [
  { name: "atto", memory: "64MB", class: "r", cpu: "30m", price: 0.75 },
  { name: "atto", memory: "64MB", class: "m", cpu: "20m", price: 0.60 },
  { name: "atto", memory: "64MB", class: "c", cpu: "60m", price: 0.90 },
  { name: "femto", memory: "128MB", class: "r", cpu: "60m", price: 1.50 },
  { name: "femto", memory: "128MB", class: "m", cpu: "30m", price: 1.20 },
  { name: "femto", memory: "128MB", class: "c", cpu: "90m", price: 1.75 },
  { name: "pico", memory: "256MB", class: "r", cpu: "120m", price: 3.00 },
  { name: "pico", memory: "256MB", class: "m", cpu: "90m", price: 2.40 },
  { name: "pico", memory: "256MB", class: "c", cpu: "150m", price: 3.50 }
];

export const pageHeaders = [
  { title: 'Dashboard', url: '/dashboard' , subText:'Get real-time insights on cost, deployments, resource usage, and endpoint access—all in one place.'},
  { title: 'Deployments', url: '/deployment', subText:'Upload a ZIP or connect to VCS to automate deployment, configuration, and scaling.' },
  { title: 'New Deployment', url: '/create-deployment', subText:'Deploy your app to production effortlessly' },
  { title: 'Tools', url: '/tools', subText:'Create tools for persistent services like databases, build agents, or dev environments.' },
  { title: 'Endpoints', url: '/endpoints', subText:'' },
  { title: 'Configs', url: '/configs', subText:'' },
  { title: 'Secrets', url: '/secrets', subText:'' },
  { title: 'Volumes', url: '/volumes', subText:'' },
  { title: 'Settings', url: '/settings', subText:'' },
  { title: 'Deployment Details', url: '/deployment/deployment-details', subText:'' },
  { title: 'Account Settings', url: '/account-settings', subText:'' },
  { title: 'Projects', url: '/projects', subText:'' },
  { title: 'Create Project', url: '/create-project', subText:'Create and configure your project within minutes to deploy your application.' },
  { title: 'Project Preferences', url: '/projects/project-preferences', subText:'' },
  { title: 'Create Environment', url: '/create-environment', subText:'Create your Environment' },
  { title: 'Environment Preferences', url: '/environment-preferences', subText:'' },
  { title: 'Create Tool', url: '/create-tool', subText:'' },
  { title: 'Invoice List', url: '/invoice-list', subText:'View and manage invoices for each billing cycle.' },
  { title: 'Users', url: '/users-list', subText:'' },
];