import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { CasdoorService } from './casdoor.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router,
    private casdoorService: CasdoorService
  ) { }

  canActivate(): Observable<boolean> {
    return this.authService.isAuthenticated().pipe(
      tap(isAuth => console.log('AuthGuard Check:', isAuth)),
      map(isAuth => {
        if (!isAuth) {
          console.log('User not authenticated, redirecting to login...');
          window.location.href = this.casdoorService.getLoginUrl();
          return false; // Prevents navigation
        }
        return true; // Allows navigation
      })
    );
  }
}
