import { Injectable } from '@angular/core';
import { HttpEvent, HttpInterceptor, HttpHandler, HttpRequest, HttpResponse, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize, tap } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';
import { SharedService } from '../../shared/services/shared.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(
    private loaderService: SharedService,
    private authService: AuthService,
    private toastr: ToastrService,
    private router: Router
  ) { }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    this.loaderService.show();
    const token = localStorage.getItem('casdoor_token');

    let request = req;

    if (token) {
      request = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    return next.handle(request).pipe(
      tap((event: HttpEvent<any>) => {
        if (event instanceof HttpResponse) {
          this.loaderService.hide();
        }
      }),
      catchError((error: HttpErrorResponse) => {
        this.loaderService.hide();

        if (error.status === 401) {
          if (token && this.authService.isTokenExpired(token)) {
            this.authService.logout();
            this.toastr.error('Your session has expired. Please log in again to continue.');
            this.router.navigate(['/login']);
          }
        } else if (error.status === 500) {
          console.log(error)
          this.toastr.error(error.error?.details);
        } else if (error.status === 400) {
          console.log(error)
          this.toastr.error(error.error.message);
        }
        return throwError(error);
      }),
      finalize(() => {
        setTimeout(() => {
          this.loaderService.hide();
        }, 1000)
      })
    );
  }
}
