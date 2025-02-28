import { Routes } from '@angular/router';
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./account-settings.component').then(m => m.AccountSettingsComponent),
    data: {
      title: $localize`Account Settings`
    }
  }
];