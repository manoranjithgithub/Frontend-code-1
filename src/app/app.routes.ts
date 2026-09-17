import { Routes } from '@angular/router';
import { DefaultLayoutComponent } from './shared/components/layout';
import { AuthGuard } from '../app/core/services/auth.guard';
import { RedirectIfAuthenticatedGuard } from '../app/core/services/redirect-if-authenticated.guard';
import '@angular/localize/init';
import { environment } from '../environments/environment';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'projects',
    pathMatch: 'full',
  },
  {
    path: '',
    component: DefaultLayoutComponent,
    data: {
      breadcrumb: 'Home',
    },

    children: [
      {
        path: 'dashboard',
        canActivate: [AuthGuard],
        loadChildren: () =>
          import('./pages/dashboard/routes').then((m) => m.routes),
      },
      {
        path: 'billing',
        canActivate: [AuthGuard],
        loadChildren: () =>
          import('./pages/billing/routes').then((m) => m.routes),
      },
      {
        path: 'applications',
        canActivate: [AuthGuard],
        loadChildren: () => import('./pages/deployments/routes').then((m) => m.routes),
      },
      ...(environment.production ? [] : [{
        path: 'cronjobs',
        canActivate: [AuthGuard],
        loadChildren: () => import('./pages/cronjobs/routes').then((m) => m.routes),
      }]),
      {
        path: 'projects',
        canActivate: [AuthGuard],
        loadChildren: () => import('./pages/projects/routes').then((m) => m.routes),
      },
      {
        path: 'tools',
        canActivate: [AuthGuard],
        loadChildren: () =>
          import('./pages/tools/routes').then((m) => m.routes),
      },
      {
        path: 'llm-models',
        canActivate: [AuthGuard],
        data: {
          breadcrumb: 'LLM',
        },
        loadChildren: () =>
          import('./pages/llm/routes').then((m) => m.routes),
      },
      {
        path: 'support',
        canActivate: [AuthGuard],
        data: {
          breadcrumb: 'Support',
        },
        loadChildren: () =>
          import('./pages/support/routes').then((m) => m.routes),
      },
      {
        path: 'account-settings',
        loadChildren: () =>
          import('./pages/account-settings/routes').then((m) => m.routes),
        canActivate: [AuthGuard],
      },
      {
        path: 'users-list',
        canActivate: [AuthGuard],
        loadChildren: () =>
          import('./pages/users-list/routes').then((m) => m.routes),
      },
      {
        path: 'llm',
        canActivate: [AuthGuard],
        loadChildren: () =>
          import('./pages/llm-deployments/routes').then((m) => m.routes),
      }
    ],
  },
  {
    path: 'health',
    loadComponent: () =>
      import('./pages/health/health.component').then((m) => m.HealthComponent),
  },
  {
    path: 'callback',
    loadComponent: () =>
      import('./shared/components/redirect/redirect.component').then(
        (m) => m.RedirectComponent
      ),
  },
  {
    path: 'signup',
    loadComponent: () =>
      import('./pages/register/register.component').then(
        (m) => m.RegisterComponent
      ),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./pages/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
  },
  {
    path: 'vcs/callback',
    loadComponent: () =>
      import('./pages/vcs-callback/vcs-callback.component').then(
        (m) => m.VcsCallbackComponent
      ),
  },
  {
    path: 'login',
    canActivate: [RedirectIfAuthenticatedGuard],
    loadComponent: () =>
      import('./pages/login/login.component').then(
        (m) => m.LoginComponent
      ),
  },
  { path: '**', redirectTo: 'login' },
];
