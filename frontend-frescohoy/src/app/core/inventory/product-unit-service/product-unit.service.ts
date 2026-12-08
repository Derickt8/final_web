import type { Observable } from 'rxjs';
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@/environments/environment';
import type {
    ProductUnit,
    ProductUnitResponse,
    ProductUnitSummaryResponse,
} from './product-unit.types';

@Injectable({
    providedIn: 'root',
})
export class ProductUnitService {
    private readonly _httpClient = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/product-units`;

    findAll(
        page = 1,
        limit = 10,
        where: Record<string, unknown> = {},
        search?: string,
        sortField = 'createdAt',
        sortOrder: 'asc' | 'desc' = 'desc',
    ): Observable<ProductUnitResponse> {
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

        return this._httpClient.get<ProductUnitResponse>(this._apiUrl, {
            params,
        });
    }

    getSummary(): Observable<ProductUnitSummaryResponse[]> {
        return this._httpClient.get<ProductUnitSummaryResponse[]>(
            `${this._apiUrl}/summary`,
        );
    }

    findByProduct(idProduct: string): Observable<ProductUnit[]> {
        return this._httpClient.get<ProductUnit[]>(
            `${this._apiUrl}/product/${idProduct}`,
        );
    }

    findOne(id: string): Observable<ProductUnit> {
        return this._httpClient.get<ProductUnit>(`${this._apiUrl}/${id}`);
    }

    create(
        data: Omit<
            ProductUnit,
            'id' | 'idCompany' | 'product' | 'unit' | 'createdAt' | 'updatedAt'
        >,
    ): Observable<ProductUnit> {
        return this._httpClient.post<ProductUnit>(this._apiUrl, data);
    }

    update(id: string, data: Partial<ProductUnit>): Observable<ProductUnit> {
        return this._httpClient.patch<ProductUnit>(
            `${this._apiUrl}/${id}`,
            data,
        );
    }

    changeStatus(id: string, isActive: boolean): Observable<ProductUnit> {
        return this._httpClient.patch<ProductUnit>(
            `${this._apiUrl}/${id}/status`,
            { isActive },
        );
    }
}
