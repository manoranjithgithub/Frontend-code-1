import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { loadItems, loadItemsSuccess, loadItemsFailure } from './dropdown.actions';
import { ListItem } from '../modal/list-item.model';
import { AuthService } from 'src/app/services/auth.service';
import { Router } from '@angular/router';

@Injectable()
export class DropdownEffects {
  private apiUrl = 'https://api-gateway.paas-dev.paas.dilligentech.com/core/v1/environments';

  constructor(private actions$: Actions, private http: HttpClient, private authService: AuthService,
    private router:Router
  ) {}

  loadItems$ = createEffect(() =>
    this.actions$.pipe(
      ofType(loadItems),
      switchMap(() => {
        const accessToken = localStorage.getItem('accessToken');

        if (this.authService.isTokenExpired(`${localStorage.getItem('accessToken')}`)) {
          console.error('Access token is expired.');
          this.router.navigate(['/login']);
          return of(loadItemsFailure({ error: 'Access token is expired.' }));
        }
       
        const headers = new HttpHeaders({
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        });

        return this.http.get<ListItem[]>(this.apiUrl, { headers }).pipe(
          map(items => loadItemsSuccess({ items })),
          catchError(error => {
            console.error('Error loading items:', error);
            return of(loadItemsFailure({ error: error.message || 'An error occurred' }));
          })
        );
      })
    )
  );
}
