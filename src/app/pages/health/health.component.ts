import { Component } from '@angular/core';
import { version } from '../../../../package.json';
import { environment } from '../../../environments/environment';

/**
 * Build info page, served at /health.
 *
 * Answers "which build is this pod running, and with which env profile?" —
 * useful after a deploy, since the image is env-agnostic and only picks its
 * profile at container start.
 *
 * The version is read straight from package.json (resolveJsonModule is on), so
 * it is inlined by the bundler at build time and needs no release-time wiring.
 * Deliberately outside DefaultLayoutComponent and unguarded, so it renders
 * without a session.
 *
 * NOTE: this is a rendered page, not a machine-readable endpoint. A k8s HTTP
 * probe pointed here gets 200 + index.html from the SPA fallback for *any*
 * path, so it only proves nginx is up, not that this route exists.
 */
@Component({
  selector: 'app-health',
  standalone: true,
  template: `
    <pre style="margin: 2rem; font: 14px/1.6 ui-monospace, monospace;">{{ info }}</pre>
  `,
})
export class HealthComponent {
  readonly info = JSON.stringify(
    {
      status: 'ok',
      version,
      env: environment.envName,
      production: environment.production,
    },
    null,
    2
  );
}
