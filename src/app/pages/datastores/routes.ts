import { Routes } from '@angular/router';
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./datastores.component').then(m => m.DatastoresComponent),
    data: {
      title: $localize`Datastores`
    }
  }
];