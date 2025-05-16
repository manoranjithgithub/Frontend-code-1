import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class ToolsService {
    private apiUrl = environment.apiUrl;
    private legacyUrl = environment.legacyUrl;
    private deploymentUrl = environment.deploymentManagement;

    constructor(public http: HttpClient, private toastr: ToastrService) { }

    getToolsList(env: string) {
        return this.http.get(`${this.deploymentUrl}/tools/allInstalledTools/${env}`).pipe(
            catchError((error: HttpErrorResponse) => {
                // this.toastr.error(error.error?.error || 'Unknown error', 'Error');
                return throwError(() => new Error('Something bad happened; please try again later.'));
            })
        );
    }

    getFormDetailsByTool(id: any) {
        return this.http.get(`${this.deploymentUrl}/tools/${id}`)
            .pipe(
                catchError(this.handleError)
            );
    }

    getToolsValuesToUpdate(env: string, name: string) {
        return this.http.get(`${this.deploymentUrl}/${env}/tools/${name}/values`)
            .pipe(
                catchError(this.handleError)
            );
    }

    createTools(env: string, req: any) {
        return this.http.post(`${this.deploymentUrl}/tools/${env}`, req)
            .pipe(
                catchError(this.handleError.bind(this))
            );
    }

    getToolDetailsById(env: string, id: any) {
        return this.http.get(`${this.deploymentUrl}/${env}/tools/${id}/resources`)
            .pipe(
                catchError(this.handleError)
            );
    }

    updateTools(env: string, name: string, req: any) {
        return this.http.put(`${this.deploymentUrl}/${env}/tools/${name}`, req)
            .pipe(
                catchError(this.handleError.bind(this))
            );
    }

    deleteTools(env: string, name: string) {
        return this.http.delete(`${this.deploymentUrl}/${env}/tools/${name}`)
            .pipe(
                catchError(this.handleError.bind(this))
            );
    }

    getAvailableToolsList() {
        return this.http.get(`${this.deploymentUrl}/tools/getAllTools`)
            .pipe(
                catchError(this.handleError)
            );
    }


    private handleError(error: HttpErrorResponse) {
        if (error.error instanceof ErrorEvent) {
            console.error('An error occurred:', error.error.message);
            this.toastr.error(error.error?.message);
        } else {
            const errorMessage = error.error?.error || 'Please try again later';
            this.toastr.error(errorMessage, 'Error');
            console.error(errorMessage);
        }
        return throwError(() => new Error('Something bad happened; please try again later.'));
    }

}
