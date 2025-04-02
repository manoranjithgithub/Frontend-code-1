import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./deployment-details.component').then(m => m.DeploymentDetailsComponent),
    data: {
      title: $localize`Deployment Details`
    }
  }
];

