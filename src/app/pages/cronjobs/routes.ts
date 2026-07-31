import { Routes } from '@angular/router';
import { CronjobDetailsComponent } from './cronjob-details/cronjob-details.component';

export const routes: Routes = [
    {
        path: '',
        loadComponent: () => import('./cronjobs.component').then((m) => m.CronjobsComponent),
    },
    {
        path: 'cronjob-details',
        component: CronjobDetailsComponent,
    },
    {
        path: 'create-cronjob',
        loadComponent: () => import('./create-cronjob/create-cronjob.component').then((m) => m.CreateCronjobComponent),
    },
];
