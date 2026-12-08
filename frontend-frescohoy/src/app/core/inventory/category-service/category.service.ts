import type { Observable } from 'rxjs';
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@/environments/environment';
import type {
    Category,
    CategoryResponse,
    CategorySummaryResponse,
} from './category.types';

@Injectable({
    providedIn: 'root',
})
export class CategoryService {
    private readonly _httpClient = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/categories`;

    findAll(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        sortField = 'createdAt',
        sortOrder: 'asc' | 'desc' = 'desc',
    ): Observable<CategoryResponse> {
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

        return this._httpClient.get<CategoryResponse>(this._apiUrl, { params });
    }

    getSummary(): Observable<CategorySummaryResponse[]> {
        return this._httpClient.get<CategorySummaryResponse[]>(
            `${this._apiUrl}/summary`,
        );
    }

    create(
        data: Omit<Category, 'id' | 'idCompany' | 'createdAt' | 'updatedAt'>,
    ): Observable<Category> {
        return this._httpClient.post<Category>(this._apiUrl, data);
    }

    update(id: string, data: Partial<Category>): Observable<Category> {
        return this._httpClient.patch<Category>(`${this._apiUrl}/${id}`, data);
    }

    changeStatus(id: string, isActive: boolean): Observable<Category> {
        return this._httpClient.patch<Category>(`${this._apiUrl}/${id}/status`, {
            isActive,
        });
    }
}
