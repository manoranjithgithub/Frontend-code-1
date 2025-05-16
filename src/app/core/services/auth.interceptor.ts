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

    const url = req.url;
    const skipLoaderUrls = ['/status'];
    const skipLoader = skipLoaderUrls.some(pattern => url.includes(pattern));
    if (!skipLoader) {
      this.loaderService.show();
    }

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
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          if (token && this.authService.isTokenExpired(token)) {
            this.authService.logout();
            this.toastr.error('Your session has expired. Please log in again to continue.');
            this.router.navigate(['/login']);
          }
        } else if (error.status === 500) {
          console.error('Server error:', error);
          this.toastr.error(error.error?.details || 'Internal Server Error');
        } else if (error.status === 400) {
          console.warn('Bad request:', error);
          this.toastr.error(error.error?.message || 'Bad Request');
        }

        return throwError(() => error);
      }),
      finalize(() => {
        this.loaderService.hide();
      })
    );
  }
}