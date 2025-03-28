import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./deployments.component').then(m => m.DeploymentsComponent),
    data: {
      title: $localize`Deployments`
    },
    children: [
      {
        path: 'project',
        // canActivate: [AuthGuard],
        loadComponent: () => import('../projects/projects.component').then(m => m.ProjectsComponent),
        data: {
          title: $localize`Create Project`
        },
      }]
  }
];

