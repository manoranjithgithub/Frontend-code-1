import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class DeploymentsService {
  private apiUrl = 'https://api-gateway.paas-dev.paas.dilligentech.com/core/v1';

  constructor(public http: HttpClient) { }

  getEnvironment() {
    return this.http.get(`${this.apiUrl}/environments`)
      .pipe(
        catchError(this.handleError)
      );
  }

  getDeployments(env:string){
    return this.http.get(`${this.apiUrl}/environments/${env}/deployments`)
      .pipe(
        catchError(this.handleError)
      );
  }
  
  getEndPoints(env:string){
    return this.http.get(`${this.apiUrl}/environments/${env}/endpoints`)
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
    return throwError('Something bad happened; please try again later.');
  }
}
