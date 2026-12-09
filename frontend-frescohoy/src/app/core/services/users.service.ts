import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { UserRole } from '@/app/core/auth/auth.types';
import { environment } from '@/environments/environment';

export type User = {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type UserPayload = {
    fullName: string;
    email: string;
    password?: string;
    role?: UserRole;
};

@Injectable({ providedIn: 'root' })
export class UsersService {
    private readonly _http = inject(HttpClient);
    private readonly _url = `${environment.serviceInventory}/users`;

    getAll(): Observable<User[]> {
        return this._http.get<User[]>(this._url);
    }

    create(payload: UserPayload): Observable<User> {
        return this._http.post<User>(this._url, payload);
    }

    update(id: string, payload: UserPayload): Observable<User> {
        return this._http.patch<User>(`${this._url}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<User> {
        return this._http.patch<User>(`${this._url}/${id}/status`, { isActive });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._url}/${id}`);
    }
}
