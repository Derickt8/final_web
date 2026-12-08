import type { Observable } from 'rxjs';
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@/environments/environment';
import type {
    Unit,
    UnitResponse,
    UnitSummaryResponse,
} from './unit.types';

@Injectable({
    providedIn: 'root',
})
export class UnitService {
    private readonly _httpClient = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/units`;

    findAll(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        sortField = 'createdAt',
        sortOrder: 'asc' | 'desc' = 'desc',
    ): Observable<UnitResponse> {
        let params = new HttpParams()
            .set('page', page)
            .set('limit', limit)
            .set('sortField', sortField)
            .set('sortOrder', sortOrder);

        if (Object.keys(where).length > 0) {
            params = params.set('where', JSON.stringify(where));
        }

        if (search?.trim()) {
            params = params.set('search', search.trim());
        }

        return this._httpClient.get<UnitResponse>(this._apiUrl, { params });
    }

    getSummary(): Observable<UnitSummaryResponse[]> {
        return this._httpClient.get<UnitSummaryResponse[]>(
            `${this._apiUrl}/summary`,
        );
    }

    findOne(id: string): Observable<Unit> {
        return this._httpClient.get<Unit>(`${this._apiUrl}/${id}`);
    }

    create(
        data: Omit<Unit, 'id' | 'createdAt' | 'updatedAt'>,
    ): Observable<Unit> {
        return this._httpClient.post<Unit>(this._apiUrl, data);
    }

    update(id: string, data: Partial<Unit>): Observable<Unit> {
        return this._httpClient.patch<Unit>(`${this._apiUrl}/${id}`, data);
    }

    changeStatus(id: string, isActive: boolean): Observable<Unit> {
        return this._httpClient.patch<Unit>(`${this._apiUrl}/${id}/status`, {
            isActive,
        });
    }
}
