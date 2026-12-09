import { inject, Injectable, signal } from '@angular/core';
import { jwtDecode } from 'jwt-decode';
import { LocalStorage } from '@/app/core/local-storage';
import type {
    AuthResponse,
    JwtPayload,
    SessionUser,
    UserRole,
} from './auth.types';

@Injectable({
    providedIn: 'root',
})
export class SessionService {
    private readonly _localStorage = inject(LocalStorage);
    private readonly accessTokenKey = 'frescohoy_access_token';
    private readonly userKey = 'frescohoy_user';
    private readonly _user = signal<SessionUser | null>(
        this.loadUserFromStorage(),
    );

    readonly userSignal = this._user.asReadonly();

    get accessToken(): string | null {
        return this._localStorage.getItem(this.accessTokenKey);
    }

    get user(): SessionUser | null {
        return this._user();
    }

    get userRole(): UserRole | null {
        return this._user()?.role ?? null;
    }

    get isAdmin(): boolean {
        return this.userRole === 'ADMIN';
    }

    get isTokenExpired(): boolean {
        const token = this.accessToken;
        if (!token) {
            return true;
        }
        try {
            const decoded = jwtDecode<JwtPayload>(token);
            const now = Math.floor(Date.now() / 1000);
            return !decoded.exp || decoded.exp <= now;
        } catch {
            return true;
        }
    }

    get isAuthenticated(): boolean {
        return !!this.accessToken && !!this._user() && !this.isTokenExpired;
    }

    setSession(response: AuthResponse): void {
        this._localStorage.setItem(this.accessTokenKey, response.accessToken);
        this._localStorage.setItem(this.userKey, JSON.stringify(response.user));
        this._user.set(response.user);
    }

    clearSession(): void {
        this._localStorage.removeItem(this.accessTokenKey);
        this._localStorage.removeItem(this.userKey);
        this._user.set(null);
    }

    private loadUserFromStorage(): SessionUser | null {
        const value = this._localStorage.getItem(this.userKey);
        if (!value) {
            return null;
        }
        try {
            const parsed = JSON.parse(value) as Partial<SessionUser>;
            if (!parsed?.id || !parsed?.email || !parsed?.role) {
                this._localStorage.removeItem(this.userKey);
                return null;
            }
            return parsed as SessionUser;
        } catch {
            this._localStorage.removeItem(this.userKey);
            return null;
        }
    }
}
