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

  getCostForecast(accountId: string): Observable<any> {
    return this.http.get(`${this.pricingManagement}/costs/forecast?account_id=${accountId}&group_by=none`, {
      headers: this.getAuthHeaders()
    }).pipe(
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

  getAccountBudget(accountId: string): Observable<any> {
    return this.http.get(`${this.userManagementBaseUrl}/accountBudgets/account-budgets/${accountId}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  createAccountBudget(accountId: string, dailyBudget: number, monthlyBudget: number): Observable<any> {
    const payload = {
      daily_budget: Number(dailyBudget) || 0,
      monthly_budget: Number(monthlyBudget) || 0
    };
    return this.http.post(`${this.userManagementBaseUrl}/accountBudgets/account-budgets/${accountId}`, payload, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  updateAccountBudget(accountId: string, dailyBudget: number, monthlyBudget: number): Observable<any> {
    const payload = {
      daily_budget: Number(dailyBudget) || 0,
      monthly_budget: Number(monthlyBudget) || 0
    };
    return this.http.put(`${this.userManagementBaseUrl}/accountBudgets/account-budgets/${accountId}`, payload, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  deleteAccountBudget(accountId: string): Observable<any> {
    return this.http.delete(`${this.userManagementBaseUrl}/accountBudgets/account-budgets/${accountId}`, {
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
    return this.http.get(`${this.userManagementBaseUrl}/accountNotificationRecipients/account-notification-recipients/${accountId}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  getNotificationRecipientById(recipientId: string): Observable<any> {
    return this.http.get(`${this.userManagementBaseUrl}/accountNotificationRecipients/account-notification-recipient/${recipientId}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  addNotificationRecipient(accountId: string, email: string, notificationType: string = 'limit_alerts'): Observable<any> {
    const payload = {
      email,
      notification_type: notificationType
    };
    return this.http.post(`${this.userManagementBaseUrl}/accountNotificationRecipients/account-notification-recipients/${accountId}`, payload, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  updateNotificationRecipient(recipientId: string, email: string, notificationType: string = 'limit_alerts'): Observable<any> {
    const payload = {
      email,
      notification_type: notificationType
    };
    return this.http.put(`${this.userManagementBaseUrl}/accountNotificationRecipients/account-notification-recipient/${recipientId}`, payload, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
  }

  deleteNotificationRecipient(recipientId: string): Observable<any> {
    return this.http.delete(`${this.userManagementBaseUrl}/accountNotificationRecipients/account-notification-recipient/${recipientId}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(this.handleError.bind(this))
    );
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
