import type { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import type {
    PaymentMethod,
    PaymentMethodResponse,
} from '@/app/core/payment-methods/payment-method.types';
import { paginateAndFilter } from '@/app/core/utils/pagination.utils';
import { environment } from '@/environments/environment';

@Injectable({ providedIn: 'root' })
export class PaymentMethodsService {
    private readonly _http = inject(HttpClient);
    private readonly _apiUrl = `${environment.serviceInventory}/payment-methods`;

    findAll(
        page = 1,
        limit = 10,
        where: { isActive?: boolean } = {},
        search = '',
    ): Observable<PaymentMethodResponse> {
        return this._http.get<PaymentMethod[]>(this._apiUrl).pipe(
            map((items) =>
                paginateAndFilter(
                    items,
                    page,
                    limit,
                    search,
                    (item, term) => item.name.toLowerCase().includes(term),
                    (item) =>
                        where.isActive === undefined ||
                        item.isActive === where.isActive,
                ),
            ),
        );
    }

    findById(id: string): Observable<PaymentMethod> {
        return this._http.get<PaymentMethod>(`${this._apiUrl}/${id}`);
    }

    create(payload: Partial<PaymentMethod>): Observable<PaymentMethod> {
        return this._http.post<PaymentMethod>(this._apiUrl, payload);
    }

    update(
        id: string,
        payload: Partial<PaymentMethod>,
    ): Observable<PaymentMethod> {
        return this._http.patch<PaymentMethod>(
            `${this._apiUrl}/${id}`,
            payload,
        );
    }

    changeStatus(id: string, isActive: boolean): Observable<PaymentMethod> {
        return this._http.patch<PaymentMethod>(
            `${this._apiUrl}/${id}/status`,
            { isActive },
        );
    }

    remove(id: string): Observable<void> {
        return this._http.delete<void>(`${this._apiUrl}/${id}`);
    }
}
