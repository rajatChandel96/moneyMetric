import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { from, switchMap, catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const router = inject(Router);

    // We use 'from' to convert the Promise from Preferences into an Observable
    return from(Preferences.get({ key: 'accessToken' })).pipe(
        switchMap((tokenObj) => {
            const token = tokenObj.value;
            let clonedReq = req;

            if (token) {
                // Clone the request and add the Authorization header
                clonedReq = req.clone({
                    setHeaders: {
                        Authorization: `Bearer ${token}`,
                        'ngrok-skip-browser-warning': 'true'
                    }
                });
            } else {
                clonedReq = req.clone({
                    setHeaders: {
                        'ngrok-skip-browser-warning': 'true'
                    }
                });
            }

            return next(clonedReq).pipe(
                catchError((error: HttpErrorResponse) => {
                    if (error.status === 401) {
                        // Session timeout - Redirect to login page
                        console.warn('Session timeout (401). Redirecting to login...');
                        
                        // Clear storage on 401
                        Preferences.clear();
                        
                        // Redirect to login
                        router.navigate(['/login'], { replaceUrl: true });
                    }
                    return throwError(() => error);
                })
            );
        })
    );
};
