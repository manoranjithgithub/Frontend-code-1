import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class DeploymentsService {
  private apiUrl = environment.apiUrl;
  private legacyUrl = environment.legacyUrl;
  private deploymentManagement = environment.deploymentManagement;
  private userApiUrl = environment.usermanagementApiUrl;

  constructor(public http: HttpClient, private toastr: ToastrService) { }

  getDefualtConfigInfo() {
    return this.http.get(`${this.deploymentManagement}/deploymentSettings`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  integrateWithGitHub() {
    return this.http.get(`${this.deploymentManagement}/github`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  integrateWithGitLab() {
    return this.http.get(`${this.deploymentManagement}/gitlab`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getCallback(auth_code: string) {
    const params = new HttpParams()
      .set('code', auth_code);
    return this.http.get(`${this.deploymentManagement}/github/callback`, { params })
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getGitLabCallback(auth_code: string) {
    const params = new HttpParams()
      .set('code', auth_code);
    return this.http.get(`${this.deploymentManagement}/gitlab/callback`, { params })
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getGitLabUserRepos() {
    return this.http.get(`${this.deploymentManagement}/gitlab/repos`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getGitLabUserProfile() {
    return this.http.get(`${this.deploymentManagement}/gitlab/userprofile`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getDeployments(env: string) {
    return this.http.get(`${this.apiUrl}/${env}/deployments`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  getUserRepos() {
    return this.http.get(`${this.deploymentManagement}/github/repos`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }

  getUserProfile() {
    return this.http.get(`${this.deploymentManagement}/github/userprofile`)
      .pipe(
        catchError(this.handleError.bind(this))
      );
  }
  private handleError(error: HttpErrorResponse) {
    if (error.error instanceof ErrorEvent) {
      console.error('An error occurred:', error.error.message);
      this.toastr.error(error.error?.error)
    } else {
      const errorMessage = error.error?.error || 'Please try again later';
      //this.toastr.error(errorMessage, 'Error');
      console.error(errorMessage);
    }

    return throwError('Something bad happened; please try again later.');
  }

  getGitLabbranch(repoId:any){
    return this.http.get(`https://api.dev.nimbuz.cloud/deployment-management/v1/gitlab/repos/${repoId}/branches`)
  }
  
  getGitHubBranch(full_name: any){
    return this.http.get(`https://api.dev.nimbuz.cloud/deployment-management/v1/github/repos/${full_name}/branches`)
  }
}
