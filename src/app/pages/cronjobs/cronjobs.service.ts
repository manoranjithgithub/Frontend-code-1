import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class CronjobsService {
    private deploymentManagement = environment.deploymentManagement;

    constructor(private http: HttpClient) { }

    getCronjobs(environmentId: string, projectId: string) {
        return this.http
            .get(`${this.deploymentManagement}/cronjobs/list?environmentId=${environmentId}&projectId=${projectId}`)
            .pipe(catchError(this.handleError.bind(this)));
    }

    getCronjobExecutions(environmentId: string, projectId: string, cronjobId: string, cronjobName?: string) {
        let params = new HttpParams()
            .set('environmentId', environmentId)
            .set('projectId', projectId)
            .set('page', '1')
            .set('limit', '100');

        if (cronjobId) {
            params = params.set('cronjobId', cronjobId);
        }

        if (cronjobName) {
            params = params.set('name', cronjobName);
        }

        return this.http
            .get(`${this.deploymentManagement}/cronjobs/executions`, { params })
            .pipe(catchError(this.handleError.bind(this)));
    }

    createCronjob(payload: any) {
        return this.http
            .post(`${this.deploymentManagement}/cronjobs`, payload)
            .pipe(catchError(this.handleError.bind(this)));
    }

    updateCronjobAction(payload: { projectId: string; environmentId: string; cronjobId: string; action: 'start' | 'stop' }) {
        return this.http
            .put(`${this.deploymentManagement}/cronjobs/action`, payload)
            .pipe(catchError(this.handleError.bind(this)));
    }

    deleteCronjob(cronjobId: string, environmentId: string, projectId: string) {
        return this.http
            .delete(`${this.deploymentManagement}/cronjobs`, {
                body: { projectId, environmentId, cronjobId }
            })
            .pipe(catchError(this.handleError.bind(this)));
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
