import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { catchError, delay } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PricingsService {
  private pricingManagement = environment.pricingManagement;
  private deploymentManagement = environment.deploymentManagement;

  constructor(public http: HttpClient) { }

  getInvoiceList(accountId: string, limit: number, offset: number) {
    return this.http.get(`${this.pricingManagement}/invoices?account_id=${accountId}&limit=${limit}&offset=${offset}`, {
      headers: this.getAuthHeaders()
    })
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getAvailableCredits(accountId: string): Observable<any> {
    return this.http.get(`${this.pricingManagement}/accounts/${accountId}/availableCredits`, {
      headers: this.getAuthHeaders()
    })
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  paynow(invoiceId: string): Observable<any> {
    return this.http.post<any>(`${this.pricingManagement}/pay`, { invoiceId })
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getPdfInvoice(invoiceId: string): Observable<any> {
    return this.http.get(`${this.pricingManagement}/invoices/${invoiceId}/presign`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  downloadPdfInvoice(invoiceId: string): Observable<any> {
    return this.http.get(`${this.pricingManagement}/invoices/${invoiceId}/presign?download=true`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getDeployments(projectId: string, envId: string) {
    return this.http.get(`${this.deploymentManagement}/deployments?projectId=${projectId}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  getToolsList(env: string) {
    return this.http.get(`${this.deploymentManagement}/tools/installed/${env}`).pipe(
      catchError(this.handleError.bind(this))
    );
  }
  getInstanceTypes() {
    return this.http.get(`${this.pricingManagement}/public/pricing-catalog`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  getCostByService(accountId: string,  fromDate: string, toDate: string, envId?: string, projectId?: string ) {
    let params = new HttpParams()
      .set('accountId', accountId)
      .set('from', fromDate)
      .set('to', toDate);
    if (envId) {
      params = params.set('environmentId', envId);
    }
    if (projectId) {
      params = params.set('projectId', projectId);
    }
    return this.http.get(`${this.pricingManagement}/costs/costexplorer?`, { params })
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getDeploymentById(deploymentId: string) {
    const envId = JSON.parse(localStorage.getItem('environment') || '{}').id;
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;

    return this.http.get(`${this.deploymentManagement}/deployments?deploymentId=${deploymentId}&environmentId=${envId}&projectId=${projectId}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  getToolById(env: string, id: any) {
    const projectId = JSON.parse(localStorage.getItem('project') || '{}').id;
    return this.http.get(`${this.deploymentManagement}/tools/values?environmentId=${env}&name=${id}&projectId=${projectId}`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  private userManagementBaseUrl = environment.usermanagementBaseUrl;

  getAccountUsageLimits(accountId: string): Observable<any> {
    return this.http.get(`${this.userManagementBaseUrl}/accountLimits/account-limits/${accountId}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  createAccountUsageLimits(accountId: string, dailyLimit: number, monthlyLimit: number, existingLimits?: any): Observable<any> {
    const payload = {
      max_projects: Number(existingLimits?.maxProjects ?? existingLimits?.max_projects ?? 10),
      max_environments: Number(existingLimits?.maxEnvironments ?? existingLimits?.max_environments ?? 20),
      max_env_per_project: Number(existingLimits?.maxEnvPerProject ?? existingLimits?.max_env_per_project ?? 3),
      max_llm_limit_per_environment: Number(existingLimits?.maxLlmLimitPerEnvironment ?? existingLimits?.max_llm_limit_per_environment ?? 5),
      max_llm_limit: Number(existingLimits?.maxLlmLimit ?? existingLimits?.max_llm_limit ?? 5),
      daily_usage_cost_limit: Number(dailyLimit) || 0,
      monthly_usage_cost_limit: Number(monthlyLimit) || 0
    };
    return this.http.post(`${this.userManagementBaseUrl}/accountLimits/account-limits/${accountId}`, payload, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  updateAccountUsageLimits(accountId: string, dailyLimit: number, monthlyLimit: number, existingLimits?: any): Observable<any> {
    const payload = {
      max_projects: Number(existingLimits?.maxProjects ?? existingLimits?.max_projects ?? 10),
      max_environments: Number(existingLimits?.maxEnvironments ?? existingLimits?.max_environments ?? 20),
      max_env_per_project: Number(existingLimits?.maxEnvPerProject ?? existingLimits?.max_env_per_project ?? 3),
      max_llm_limit_per_environment: Number(existingLimits?.maxLlmLimitPerEnvironment ?? existingLimits?.max_llm_limit_per_environment ?? 5),
      max_llm_limit: Number(existingLimits?.maxLlmLimit ?? existingLimits?.max_llm_limit ?? 5),
      daily_usage_cost_limit: Number(dailyLimit) || 0,
      monthly_usage_cost_limit: Number(monthlyLimit) || 0
    };
    return this.http.put(`${this.userManagementBaseUrl}/accountLimits/account-limits/${accountId}`, payload, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  getNotificationRecipients(accountId: string): Observable<any> {
    const defaultRecipients = [
      { id: '1', email: 'alerts@company.com' },
      { id: '2', email: 'finance@company.com' },
      { id: '3', email: 'devops@company.com' }
    ];
    try {
      const key = `nimbuz_recipients_${accountId}`;
      const stored = localStorage.getItem(key);
      if (stored) {
        return of({ success: true, data: JSON.parse(stored) }).pipe(delay(150));
      } else {
        localStorage.setItem(key, JSON.stringify(defaultRecipients));
        return of({ success: true, data: defaultRecipients }).pipe(delay(150));
      }
    } catch (e) {
      return of({ success: true, data: defaultRecipients }).pipe(delay(150));
    }
  }

  addNotificationRecipient(accountId: string, email: string): Observable<any> {
    try {
      const key = `nimbuz_recipients_${accountId}`;
      const stored = localStorage.getItem(key);
      const list = stored ? JSON.parse(stored) : [
        { id: '1', email: 'alerts@company.com' },
        { id: '2', email: 'finance@company.com' },
        { id: '3', email: 'devops@company.com' }
      ];
      
      const exists = list.some((item: any) => item.email.toLowerCase() === email.toLowerCase());
      if (exists) {
        return throwError(() => new Error('Email already exists in the recipient list'));
      }

      const newRecipient = { id: String(Date.now()), email };
      list.push(newRecipient);
      localStorage.setItem(key, JSON.stringify(list));
      return of({ success: true, data: newRecipient }).pipe(delay(150));
    } catch (e: any) {
      return throwError(() => new Error(e.message || 'Failed to add recipient'));
    }
  }

  deleteNotificationRecipient(accountId: string, email: string): Observable<any> {
    try {
      const key = `nimbuz_recipients_${accountId}`;
      const stored = localStorage.getItem(key);
      if (stored) {
        let list = JSON.parse(stored);
        list = list.filter((item: any) => item.email.toLowerCase() !== email.toLowerCase());
        localStorage.setItem(key, JSON.stringify(list));
      }
      return of({ success: true }).pipe(delay(150));
    } catch (e) {
      return throwError(() => new Error('Failed to delete recipient'));
    }
  }

  updateNotificationRecipient(accountId: string, oldEmail: string, newEmail: string): Observable<any> {
    try {
      const key = `nimbuz_recipients_${accountId}`;
      const stored = localStorage.getItem(key);
      const list = stored ? JSON.parse(stored) : [];
      const recipient = list.find((item: any) => item.email.toLowerCase() === oldEmail.toLowerCase());
      if (recipient) {
        recipient.email = newEmail;
        localStorage.setItem(key, JSON.stringify(list));
        return of({ success: true, data: recipient }).pipe(delay(150));
      } else {
        return throwError(() => new Error('Recipient not found'));
      }
    } catch (e: any) {
      return throwError(() => new Error(e.message || 'Failed to update recipient'));
    }
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Something went wrong. Please try again later.';

    if (error.error) {
      if (error.error.error?.details) {
        errorMessage = error.error.error.details;
      } else if (error.error.message) {
        errorMessage = error.error.message;
      } else if (typeof error.error?.error === 'string') {
        errorMessage = error.error.error;
      }
    }
    return throwError(() => new Error(errorMessage));
  }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }


}
