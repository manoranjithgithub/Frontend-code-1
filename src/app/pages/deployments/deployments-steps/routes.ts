import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./deployments-steps.component').then(m => m.DeploymentsStepsComponent),
    data: {
      title: $localize`Deployments`
    }
  }
];
