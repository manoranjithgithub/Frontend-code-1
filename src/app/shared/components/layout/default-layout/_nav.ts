import { INavData } from '@coreui/angular';
import { environment } from '../../../../../environments/environment';

export const navItems: INavData[] = [


  {
    name: 'Projects',
    url: '/projects',
    icon: 'bi bi-folder'
  },
  {
    name: 'Dashboard',
    url: '/dashboard',
    icon: 'bi bi-speedometer'
  },
  {
    name: 'Applications',
    url: '/applications',
    icon: 'bi bi-cloud-upload'
  },
  {
    name: 'Cronjobs',
    url: '/cronjobs',
    icon: 'bi bi-clock-history',
    badge: {
      text: 'Beta',
      color: 'warning'
    }
  },
  {
    name: 'Tools',
    url: '/tools',
    icon: 'bi bi-tools'
  },
  {
    name: 'AI Models',
    url: '/llm-models',
    icon: 'bi bi-cpu'
  },
  {
    name: 'Billing',
    url: '/billing',
    icon: 'bi bi-receipt'
  },
  {
    name: 'Support',
    url: '/support',
    icon: 'bi bi-life-preserver'
  },
  // {
  //   name: 'LLM Deployments',
  //   url: '/llm',
  //   icon: 'bi bi-cloud-upload'
  // }
]
