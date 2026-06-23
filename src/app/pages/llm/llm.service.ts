import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class LLMService {
  private llmGatewayBaseUrl = environment.llmGatewayBaseUrl;

  constructor(private http: HttpClient) {}

  getAddedModels(): Observable<any> {
    return this.http
      .get(`${this.llmGatewayBaseUrl}/llms`)
      .pipe(catchError(this.handleError.bind(this)));
  }

  getAvailableModels(): Observable<any> {
    return this.http
      .get(`${this.llmGatewayBaseUrl}/models`)
      .pipe(catchError(this.handleError.bind(this)));
  }

  addModel(payload: any): Observable<any> {
    return this.http
      .post(`${this.llmGatewayBaseUrl}/llms`, payload)
      .pipe(catchError(this.handleError.bind(this)));
  }

  updateRateLimit(id: string, keyId: string, rateLimitPerMinute: number): Observable<any> {
    return this.http
      .put(`${this.llmGatewayBaseUrl}/llms/${id}/keys/${keyId}/rate-limit`, { rateLimitPerMinute })
      .pipe(catchError(this.handleError.bind(this)));
  }

  rotateKey(id: string): Observable<any> {
    return this.http
      .post(`${this.llmGatewayBaseUrl}/llms/${id}/rotate-key`, {})
      .pipe(catchError(this.handleError.bind(this)));
  }

  getKeyUsage(id: string, keyId: string, query?: { from?: string; to?: string; limit?: number }): Observable<any> {
    const params: any = {};
    if (query?.from) params.from = query.from;
    if (query?.to) params.to = query.to;
    if (query?.limit !== undefined && query?.limit !== null) params.limit = query.limit;

    return this.http
      .get(`${this.llmGatewayBaseUrl}/llms/${id}/keys/${keyId}/usage`, { params })
      .pipe(catchError(this.handleError.bind(this)));
  }

  revokeLlm(id: string): Observable<any> {
    return this.http
      .post(`${this.llmGatewayBaseUrl}/llms/${id}/revoke`, {})
      .pipe(catchError(this.handleError.bind(this)));
  }

  generateEnvApiKey(envId: string): Observable<any> {
    return this.http
      .post(`${this.llmGatewayBaseUrl}/llms/create-env-key`, { envId })
      .pipe(catchError(this.handleError.bind(this)));
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Something went wrong. Please try again later.';

    if (error.error) {
      if (error.error.error?.details) {
        errorMessage = error.error.error.details;
      } else if (error.error.error?.message) {
        errorMessage = error.error.error.message;
      } else if (error.error.message) {
        errorMessage = error.error.message;
      }
    }

    return throwError(() => new Error(errorMessage));
  }
}
