import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '@/environments/environment';
import type {
    AuthResponse,
    LoginPayload,
    RegisterPayload,
} from './auth.types';
import { SessionService } from './session.service';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    private readonly _http = inject(HttpClient);
    private readonly _sessionService = inject(SessionService);
    private readonly _apiUrl = `${environment.serviceInventory}/auth`;

    login(payload: LoginPayload): Observable<AuthResponse> {
        this._sessionService.clearSession();
        return this._http
            .post<AuthResponse>(`${this._apiUrl}/login`, {
                email: payload.email.trim().toLowerCase(),
                password: payload.password,
            })
            .pipe(tap((response) => this._sessionService.setSession(response)));
    }

    register(payload: RegisterPayload): Observable<AuthResponse> {
        this._sessionService.clearSession();
        return this._http
            .post<AuthResponse>(`${this._apiUrl}/register`, {
                fullName: payload.fullName.trim(),
                email: payload.email.trim().toLowerCase(),
                password: payload.password,
            })
            .pipe(tap((response) => this._sessionService.setSession(response)));
    }

    signOut(): void {
        this._sessionService.clearSession();
    }
}
