import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@/environments/environment';

export type Unit = {
    id: string;
    name: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type UnitPayload = {
    name: string;
};

@Injectable({ providedIn: 'root' })
export class UnitsService {
    private readonly _http = inject(HttpClient);
    private readonly _url = `${environment.serviceInventory}/units`;

    getAll(): Observable<Unit[]> {
        return this._http.get<Unit[]>(this._url);
    }

    create(payload: UnitPayload): Observable<Unit> {
        return this._http.post<Unit>(this._url, payload);
    }

    update(id: string, payload: UnitPayload): Observable<Unit> {
        return this._http.patch<Unit>(`${this._url}/${id}`, payload);
    }

    changeStatus(id: string, isActive: boolean): Observable<Unit> {
        return this._http.patch<Unit>(`${this._url}/${id}/status`, { isActive });
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._url}/${id}`);
    }
}
