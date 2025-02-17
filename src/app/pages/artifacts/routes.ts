import { Routes } from '@angular/router';
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./artifacts.component').then(m => m.ArtifactsComponent),
    data: {
      title: $localize`Artifacts`
    }
  }
];