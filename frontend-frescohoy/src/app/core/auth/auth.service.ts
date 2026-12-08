import type { Observable } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, tap, throwError } from 'rxjs';
import { environment } from '@/environments/environment';
import type { SignInCredentials, SignInResponse } from './auth.types';
import { SessionService } from './session.service';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    private readonly _httpClient = inject(HttpClient);
    private readonly _sessionService = inject(SessionService);
    private readonly _apiUrl = `${environment.serviceSecurity}/auth`;

    signIn(credentials: SignInCredentials): Observable<SignInResponse> {
        this._sessionService.clearSession();
        const payload: SignInCredentials = {
            identification: credentials.identification.trim(),
            alias: credentials.alias,
            password: credentials.password,
        };

        return this._httpClient
            .post<SignInResponse>(`${this._apiUrl}/signing`, payload)
            .pipe(
                tap((response) => {
                    this._sessionService.setSession(response);
                }),
                catchError((error: HttpErrorResponse) => {
                    return throwError(() => error);
                }),
            );
    }

    signOut(): void {
        this._sessionService.clearSession();
    }
}
