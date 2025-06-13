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
  { title: 'Dashboard', url: '/dashboard' , subText:'Get a comprehensive overview of your environment with real-time insights into cost (spent & estimated), deployment statuses (active, failed, paused), resource usage (CPU, memory, storage), and endpoint access via Kubernetes ingresses—all in one place.'},
  { title: 'Deployments', url: '/deployment', subText:'Manage and Track Your Deployments Efficiently' },
  { title: 'New Deployment', url: '/create-deployment', subText:'Deploy your app to production effortlessly' },
  { title: 'Tools', url: '/tools', subText:'Create a Tool to support your applications with persistent, long-running services like databases, build agents, or development environments.' },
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
  { title: 'Invoice List', url: '/invoice-list', subText:'Access your complete invoice history for every billing period. or View and manage all invoices generated for each billing cycle.' },
  { title: 'Users', url: '/users-list', subText:'' },
];