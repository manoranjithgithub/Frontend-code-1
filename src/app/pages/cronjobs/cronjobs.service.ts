import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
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
