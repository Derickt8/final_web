import type { Observable } from 'rxjs';
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@/environments/environment';
import type {
    Product,
    ProductResponse,
    ProductSummaryResponse,
} from './product.types';

@Injectable({
    providedIn: 'root',
})
export class ProductService {
    private readonly _httpClient = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/products`;

    findAll(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        sortField = 'createdAt',
        sortOrder: 'asc' | 'desc' = 'desc',
    ): Observable<ProductResponse> {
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

        return this._httpClient.get<ProductResponse>(this._apiUrl, { params });
    }

    getSummary(): Observable<ProductSummaryResponse[]> {
        return this._httpClient.get<ProductSummaryResponse[]>(
            `${this._apiUrl}/summary`,
        );
    }

    findOne(id: string): Observable<Product> {
        return this._httpClient.get<Product>(`${this._apiUrl}/${id}`);
    }

    create(
        data: Omit<
            Product,
            | 'id'
            | 'idCompany'
            | 'category'
            | 'productUnits'
            | 'createdAt'
            | 'updatedAt'
        >,
    ): Observable<Product> {
        return this._httpClient.post<Product>(this._apiUrl, data);
    }

    update(id: string, data: Partial<Product>): Observable<Product> {
        return this._httpClient.patch<Product>(`${this._apiUrl}/${id}`, data);
    }

    changeStatus(id: string, isActive: boolean): Observable<Product> {
        return this._httpClient.patch<Product>(`${this._apiUrl}/${id}/status`, {
            isActive,
        });
    }
}
