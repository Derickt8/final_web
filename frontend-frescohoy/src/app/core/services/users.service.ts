import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import type { User, UserResponse } from '@/app/core/users/user.types';
import { paginateAndFilter } from '@/app/core/utils/pagination.utils';
import { environment } from '@/environments/environment';

@Injectable({ providedIn: 'root' })
export class UsersService {
    private readonly _http = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/users`;

    findAll(
        page = 1,
        limit = 10,
        where: { isActive?: boolean } = {},
        search = '',
    ): Observable<UserResponse> {
        return this._http.get<User[]>(this._apiUrl).pipe(
            map((items) =>
                paginateAndFilter(
                    items,
                    page,
                    limit,
                    search,
                    (item, term) =>
                        item.fullName.toLowerCase().includes(term) ||
                        item.email.toLowerCase().includes(term) ||
                        item.role.toLowerCase().includes(term),
                    (item) =>
                        where.isActive === undefined ||
                        item.isActive === where.isActive,
                ),
            ),
        );
    }

    findById(id: string): Observable<User> {
        return this._http.get<User>(`${this._apiUrl}/${id}`);
    }

    create(payload: Partial<User>): Observable<User> {
        return this._http.post<User>(this._apiUrl, payload);
    }

    update(id: string, payload: Partial<User>): Observable<User> {
        return this._http.patch<User>(`${this._apiUrl}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<User> {
        return this._http.patch<User>(`${this._apiUrl}/${id}/status`, {
            isActive,
        });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._apiUrl}/${id}`);
    }
}
