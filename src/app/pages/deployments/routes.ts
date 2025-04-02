import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./deployments.component').then(m => m.DeploymentsComponent),
    // data: {
    //   title: $localize`Deployments`
    // },
  // },
  // {
  //   path: 'create-deployment',
  //   loadChildren: () =>
  //     import('./deployments-steps/routes').then((m) => m.routes)
  // }
    // },
    children: [
      {
        path: 'project',
        // canActivate: [AuthGuard],
        loadComponent: () => import('../projects/projects.component').then(m => m.ProjectsComponent),
        // data: {
        //   title: $localize`Create Project`
        // },
      }]
  }
];

