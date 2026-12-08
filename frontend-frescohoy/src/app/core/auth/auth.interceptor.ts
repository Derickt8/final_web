import {
    HttpErrorResponse,
    HttpHandlerFn,
    HttpInterceptorFn,
    HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SessionService } from './session.service';

export const authInterceptor: HttpInterceptorFn = (
    request: HttpRequest<unknown>,
    next: HttpHandlerFn,
) => {
    const sessionService = inject(SessionService);
    const router = inject(Router);
    const accessToken = sessionService.accessToken;
    const authRequest = accessToken
        ? request.clone({
            setHeaders: {
                Authorization: `Bearer ${accessToken}`,
            },
        })
        : request;
    return next(authRequest).pipe(
        catchError((error: HttpErrorResponse) => {
            if (error.status === 401) {
                sessionService.clearSession();
                router.navigateByUrl('/auth/sign-in');
            }
            return throwError(() => error);
        }),
    );
};