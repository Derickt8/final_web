import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import type {
    Sale,
    SaleItemInput,
    SalePreviewResult,
    SaleResponse,
} from '@/app/core/sales/sale.types';
import { paginateAndFilter } from '@/app/core/utils/pagination.utils';
import { environment } from '@/environments/environment';

@Injectable({ providedIn: 'root' })
export class SalesService {
    private readonly _http = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/sales`;

    preview(payload: {
        paymentMethodId: string;
        items: SaleItemInput[];
    }): Observable<SalePreviewResult> {
        return this._http.post<SalePreviewResult>(
            `${this._apiUrl}/preview`,
            payload,
        );
    }

    create(payload: {
        paymentMethodId: string;
        items: SaleItemInput[];
    }): Observable<Sale> {
        return this._http.post<Sale>(this._apiUrl, payload);
    }

    findAll(page = 1, limit = 10, search = ''): Observable<SaleResponse> {
        return this._http.get<Sale[]>(this._apiUrl).pipe(
            map((items) =>
                paginateAndFilter(
                    items,
                    page,
                    limit,
                    search,
                    (item, term) =>
                        item.paymentMethod.name.toLowerCase().includes(term) ||
                        (item.user?.fullName.toLowerCase().includes(term) ??
                            false) ||
                        item.items.some((si) =>
                            si.inventory.product.name
                                .toLowerCase()
                                .includes(term),
                        ),
                ),
            ),
        );
    }

    findById(id: string): Observable<Sale> {
        return this._http.get<Sale>(`${this._apiUrl}/${id}`);
    }
}
