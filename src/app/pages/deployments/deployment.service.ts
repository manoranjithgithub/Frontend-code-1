import { Injectable, NgZone } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { createSSEObservable } from '../../shared/utils/sse.utils';
import { SKIP_LOADER } from '../../core/services/auth.interceptor';

@Injectable({
  providedIn: 'root'
})
export class DeploymentsService {
  private pricingManagement = environment.pricingManagement;
  private deploymentManagement = environment.deploymentManagement;
  private logServiceUrl = environment.logServiceUrl;
  private projectsBaseUrl = environment.projectsBaseUrl;
  private metricsApiUrl = environment.metricsUrl;
  private statusReasonTooltip?: HTMLElement;

  constructor(public http: HttpClient, private zone: NgZone) { }

  getInstanceTypes() {
    return this.http.get(`${this.pricingManagement}/public/pricing-catalog`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getDeployments(envId: string) {
    return this.http.get(`${this.deploymentManagement}/deployments?environmentId=${envId}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getDeploymentById(deploymentId: string) {
    const envObj = JSON.parse(localStorage.getItem('environment') || '{}');
    const projectObj = JSON.parse(localStorage.getItem('project') || '{}');
    const envId = envObj?.id;
    const projectId = projectObj?.id;

    if (!deploymentId || !envId || !projectId) {
      return throwError(() => new Error('Missing or invalid deploymentId, environmentId, or projectId context.'));
    }

    return this.http.get(`${this.deploymentManagement}/deployments?deploymentId=${deploymentId}&environmentId=${envId}&projectId=${projectId}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  getReleaseDataById(releaseId: string) {
    return this.http.get(`${this.deploymentManagement}/releases/${releaseId}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getAvailableRepos(provider: string, projectId: string) {
    return this.http.get(`${this.projectsBaseUrl}/integrations/vcs/resources?provider=${provider}&projectId=${projectId}&type=repositories`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getReleasesByDeploymentId(deploymentId: string) {
    return this.http.get(`${this.deploymentManagement}/deployments/${deploymentId}/releases`)
  }

  createDeployement(req: any) {
    const envId = JSON.parse(localStorage.getItem('environment') || '{}').id;
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    const body = { ...req, environmentId: envId, projectId: projectId };
    return this.http.post(`${this.deploymentManagement}/deployments`, body)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  deleteDeployment(deploymentId: string) {
    const envId = JSON.parse(localStorage.getItem('environment') || '{}').id;
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    return this.http.delete(`${this.deploymentManagement}/deployments?deploymentId=${deploymentId}&environmentId=${envId}&projectId=${projectId}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  updateDeployment(deploymentId: string, req: any) {
    const envId = JSON.parse(localStorage.getItem('environment') || '{}').id;
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    const body = { ...req, environmentId: envId, projectId: projectId };
    return this.http.put(`${this.deploymentManagement}/deployments/${deploymentId}`, body)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  createEndpoint(environmentId: string, req: any) {
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    return this.http.post(`${this.deploymentManagement}/endpoints`, { environmentId, projectId, ...req })
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  getDeploymentMetrics(req: any) {
    return this.http.post(`${this.pricingManagement}/metrics`, req)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getPodsByDeploymentId(deploymentId: string) {
    return this.http.get(`${this.deploymentManagement}/deployment/${deploymentId}/getPodsByDeployment`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getAuthenticatedresponse(env: string, deploymentId: string) {
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    return this.http.get(`${this.deploymentManagement}/endpoints?id=${deploymentId}&environmentId=${env}&projectId=${projectId}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  deleteEndpoint(environmentId: string, name: string) {
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    return this.http.delete(`${this.deploymentManagement}/endpoints`, {
      body: {
        name,
        environmentId,
        projectId
      }
    }
    )
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  getSelectedDeploymentLogs(req: any, options?: { skipLoader?: boolean }) {
    const httpOptions = options?.skipLoader
      ? { context: new HttpContext().set(SKIP_LOADER, true) }
      : {};
    return this.http.post(`${this.logServiceUrl}/v1/logs`, req, httpOptions)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }


  getVCSCallback(auth_code: string, projectID: string, provider: string) {
    const req = {
      projectId: projectID,
      provider: provider
    }
    return this.http.post(`${this.projectsBaseUrl}/integrations/vcs/oauth/callback?code=${auth_code}`, req)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getAvailableBranches(projectID: string, provider: string, repoId: string | number) {
    let url = `${this.projectsBaseUrl}/integrations/vcs/resources?provider=${provider}&projectId=${projectID}&type=branches`;
    if (provider === 'gitlab') {
      url += `&repoId=${repoId}`;
    }
    if (provider === 'github' || provider === 'bitbucket') {
      url += `&repoName=${repoId}`;
    }
    return this.http.get(url).pipe(
      catchError(this.handleError.bind(this))
    );
  }


  getS3Details(fileExtension: string) {
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    const envId = JSON.parse(localStorage.getItem('environment') || '{}').id;
    return this.http.get(`${this.deploymentManagement}/artificat?fileExtension=${fileExtension}&environmentId=${envId}&projectId=${projectId}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  uploadFileToS3(url: string, file: any, contentType: string) {
    return this.http.put(url, file, {
      headers: { 'Content-Type': contentType },
      observe: 'response'
    }).pipe(
      map(response => response.status === 200 || response.status === 204),
      catchError(this.handleError.bind(this))
    );
  }
  getDeploymentMetricsByTime(envId: string, from: string, to: string, timeInterval: number, resourceType: 'cpu' | 'memory', deploymentId: string) {
    return this.http.get(`${this.metricsApiUrl}/resources?cluster=prod&namespace=${envId}&resourceType=${resourceType}&deploymentId=${deploymentId}&from=${from}&to=${to}&step=${timeInterval}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  liveReleaseStatus(deploymentId: string) {
    const token = localStorage.getItem("accessToken")!;
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    const envId = JSON.parse(localStorage.getItem('environment') || '{}').id;
    const url = `${this.deploymentManagement}/live/release/stream?deploymentId=${deploymentId}&projectId=${projectId}&environmentId=${envId}&interval=5`;
    return createSSEObservable(url, token, this.zone);
  }

  liveDeploymentData(envId: string) {
    const token = localStorage.getItem("accessToken")!;
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    const url = `${this.deploymentManagement}/live/deployment/stream?environmentId=${envId}&projectId=${projectId}&interval=5`;
    return createSSEObservable(url, token, this.zone);
  }

  cancelRelease(deploymentId: string, releaseId: string) {
    return this.http.put(`${this.deploymentManagement}/deployments/cancelBuildJob/${deploymentId}`, { releaseId })
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getDeploymentStatus(req: any) {
    const token = localStorage.getItem("accessToken")!;
    const queryParams = new URLSearchParams();
    Object.keys(req).forEach(key => {
      if (Array.isArray(req[key])) {
        queryParams.append(key, req[key].join(','));
      } else {
        queryParams.append(key, req[key]);
      }
    });
    const url = `${environment.baseUrl}/statusengine/workloads?${queryParams.toString()}&interval=5`;
    return createSSEObservable(url, token, this.zone);
  }

  escapeHtml(value: string): string {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  showStatusReasonTooltip(reasonIcon: HTMLElement, tooltipClass = 'status-reason-floating-tooltip'): void {
    const reasonText = reasonIcon.getAttribute('data-status-reason') || 'No reason available';
    this.hideStatusReasonTooltip();

    const tooltip = document.createElement('span');
    const arrow = document.createElement('span');

    tooltip.className = tooltipClass;
    tooltip.appendChild(document.createTextNode(reasonText));
    tooltip.appendChild(arrow);
    tooltip.style.cssText = [
      'position: fixed',
      'z-index: 10000',
      'display: block',
      'width: max-content',
      'max-width: 200px',
      'padding: 6px 8px',
      'border-radius: 4px',
      'background: #212529',
      'color: #fff',
      'font-family: plusFont, sans-serif',
      'font-size: 12px',
      'font-style: normal',
      'font-weight: 500',
      'line-height: 1.35',
      'text-transform: none',
      'white-space: normal',
      'pointer-events: none',
      'box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22)'
    ].join(';');

    arrow.style.cssText = [
      'position: absolute',
      'left: 50%',
      'border: 5px solid transparent',
      'transform: translateX(-50%)'
    ].join(';');

    document.body.appendChild(tooltip);
    this.statusReasonTooltip = tooltip;

    const iconRect = reasonIcon.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const margin = 8;
    const left = Math.min(
      window.innerWidth - tooltipRect.width - margin,
      Math.max(margin, iconRect.left + iconRect.width / 2 - tooltipRect.width / 2)
    );
    const showBelow = iconRect.top - tooltipRect.height - margin < 0;
    const top = showBelow
      ? iconRect.bottom + margin
      : iconRect.top - tooltipRect.height - margin;

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;

    if (showBelow) {
      arrow.style.bottom = '100%';
      arrow.style.borderBottomColor = '#212529';
    } else {
      arrow.style.top = '100%';
      arrow.style.borderTopColor = '#212529';
    }
  }

  hideStatusReasonTooltip(): void {
    this.statusReasonTooltip?.remove();
    this.statusReasonTooltip = undefined;
  }

  handleStatusReasonMouseOver(
    event: MouseEvent,
    iconSelector: string,
    tooltipClass = 'status-reason-floating-tooltip'
  ): void {
    const target = event.target as HTMLElement | null;
    const reasonIcon = target?.closest?.(iconSelector) as HTMLElement | null;

    if (!reasonIcon) return;
    this.showStatusReasonTooltip(reasonIcon, tooltipClass);
  }

  handleStatusReasonMouseOut(event: MouseEvent, iconSelector: string): void {
    const target = event.target as HTMLElement | null;
    const reasonIcon = target?.closest?.(iconSelector) as HTMLElement | null;

    if (!reasonIcon) return;

    const relatedTarget = event.relatedTarget as Node | null;
    if (relatedTarget && reasonIcon.contains(relatedTarget)) return;

    this.hideStatusReasonTooltip();
  }


  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Something went wrong. Please try again later.';

    if (error.error) {
      if (error.error.error?.details) {
        errorMessage = error.error.error.details;
      } else if (error.error.message) {
        errorMessage = error.error.message;
      }
    }
    return throwError(() => new Error(errorMessage));
  }


}
