import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {  ToastrService } from 'ngx-toastr';
@Injectable({
  providedIn: 'root'
})
export class DeploymentsService {
  private apiUrl = 'https://api-gateway.paas-dev.paas.dilligentech.com/core/v1/environments';
  private legacyUrl = 'https://api-gateway.paas-dev.paas.dilligentech.com/core/v1';

  constructor(public http: HttpClient, private toster: ToastrService) { }

  getEnvironment() {
    return this.http.get(`${this.apiUrl}/`)
      .pipe(
        catchError(this.handleError)
      );
  }

  getDeployments(env:string){
    return this.http.get(`${this.apiUrl}/${env}/deployments`)
      .pipe(
        catchError(this.handleError)
      );
  }
  
  getEndPoints(env:string){
    return this.http.get(`${this.apiUrl}/${env}/endpoints`)
      .pipe(
        catchError(this.handleError)
      );
  }
  getServiceList(env:string){
    return this.http.get(`${this.apiUrl}/${env}/service`)
      .pipe(
        catchError(this.handleError)
      );
  }

  createEndPoints(env:string, req:any){
    return this.http.post(`${this.apiUrl}/${env}/endpoints`,req)
      .pipe(
        catchError(this.handleError)
      );
  }

  getSecretsList(env:string){
    return this.http.get(`${this.apiUrl}/${env}/secrets`)
      .pipe(
        catchError(this.handleError)
      );
  }

  getToolsList(env:string){
    return this.http.get(`${this.apiUrl}/${env}/tools`)
      .pipe(
        catchError(this.handleError)
      );
  }

  getAvailableToolsList(){
    return this.http.get(`${this.legacyUrl}/tools`)
      .pipe(
        catchError(this.handleError)
      );
  }

  private handleError(error: HttpErrorResponse) {
    if (error.error instanceof ErrorEvent) {
      console.error('An error occurred:', error.error.message);
    } else {
      console.error(
        `Backend returned code ${error.status}, ` +
        `body was: ${error.error}`);
    }
    this.toster.error(error.error)
    return throwError('Something bad happened; please try again later.');
  }
}
