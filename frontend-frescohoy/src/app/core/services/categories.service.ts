import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@/environments/environment';

export type Category = {
    id: string;
    name: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type CategoryPayload = {
    name: string;
};

@Injectable({ providedIn: 'root' })
export class CategoriesService {
    private readonly _http = inject(HttpClient);
    private readonly _url = `${environment.serviceInventory}/categories`;

    getAll(): Observable<Category[]> {
        return this._http.get<Category[]>(this._url);
    }

    create(payload: CategoryPayload): Observable<Category> {
        return this._http.post<Category>(this._url, payload);
    }

    update(id: string, payload: CategoryPayload): Observable<Category> {
        return this._http.patch<Category>(`${this._url}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<Category> {
        return this._http.patch<Category>(`${this._url}/${id}/status`, {
            isActive,
        });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._url}/${id}`);
    }
}
