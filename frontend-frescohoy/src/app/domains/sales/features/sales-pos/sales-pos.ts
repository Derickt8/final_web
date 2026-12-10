import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    firstValueFrom,
    forkJoin,
    of,
    timeout,
} from 'rxjs';
import type {
    InventoryItem,
    InventoryResponse,
} from '@/app/core/inventory/inventory.types';
import type {
    PaymentMethod,
    PaymentMethodResponse,
} from '@/app/core/payment-methods/payment-method.types';
import type {
    CartLine,
    Sale,
    SaleItemInput,
    SalePreviewResult,
    SaleResponse,
} from '@/app/core/sales/sale.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import { InventoryService } from '@/app/core/services/inventory.service';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { SalesService } from '@/app/core/services/sales.service';
import { SalesCartComponent } from '@/app/domains/sales/ui/sales-cart/sales-cart';
import { SalesHistoryComponent } from '@/app/domains/sales/ui/sales-history/sales-history';
import { SalesPreviewComponent } from '@/app/domains/sales/ui/sales-preview/sales-preview';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-sales-pos',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        ButtonCreateCustomComponent,
        SalesCartComponent,
        SalesPreviewComponent,
        SalesHistoryComponent,
    ],
    templateUrl: './sales-pos.html',
    styleUrl: './sales-pos.css',
})
export default class SalesPosComponent implements OnInit {
    private readonly _salesService = inject(SalesService);
    private readonly _inventoryService = inject(InventoryService);
    private readonly _paymentMethodsService = inject(PaymentMethodsService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);

    readonly refreshButtonConfig: ButtonCustomType = {
        title: 'Actualizar datos',
        icon: 'refresh-cw',
        class: 'flex cursor-pointer items-center gap-2 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-gray-200',
    };

    private _nextCartKeySales = 2;

    protected readonly isLoadingSales = signal(false);
    protected readonly isSubmittingSales = signal(false);
    protected readonly pageIndexSales = signal(1);
    protected readonly pageSizeSales = signal(10);
    protected readonly totalRecordsSales = signal(0);
    protected readonly selectorPageIndexSales = signal(1);
    protected readonly selectorPageSizeSales = signal(10);

    protected readonly availableInventorySales = signal<InventoryItem[]>([]);
    protected readonly paymentMethodsSales = signal<PaymentMethod[]>([]);
    protected readonly salesHistoryList = signal<Sale[]>([]);
    protected readonly paymentMethodIdSales = signal('');
    protected readonly cartLinesSales = signal<CartLine[]>([
        { key: 1, inventoryId: '', quantity: 1 },
    ]);
    protected readonly previewResultSales = signal<SalePreviewResult | null>(
        null,
    );

    protected readonly searchSalesControl = new FormControl<string>('', {
        nonNullable: true,
    });

    ngOnInit(): void {
        this.setupSearchSubscriptionsSales();
        this.loadInitialDataSales();
    }

    protected loadInitialDataSales(): void {
        this.isLoadingSales.set(true);
        void this._ngxSpinnerService.show();

        forkJoin({
            inventory: this.loadInventorySales$(
                this.selectorPageIndexSales(),
                this.selectorPageSizeSales(),
                '',
            ),
            paymentMethods: this.loadPaymentMethodsSales$(
                this.selectorPageIndexSales(),
                this.selectorPageSizeSales(),
                '',
            ),
            sales: this.loadSalesHistory$(
                this.pageIndexSales(),
                this.pageSizeSales(),
                this.searchSalesControl.value.trim(),
            ),
        })
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return of(null);
                }),
                finalize(() => {
                    this.isLoadingSales.set(false);
                    void this._ngxSpinnerService.hide();
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((result) => {
                if (!result) {
                    return;
                }
                this.availableInventorySales.set(result.inventory.data);
                this.paymentMethodsSales.set(result.paymentMethods.data);
                this.salesHistoryList.set(result.sales.data);
                this.totalRecordsSales.set(result.sales.total);

                if (
                    !this.paymentMethodIdSales() &&
                    result.paymentMethods.data.length > 0
                ) {
                    this.paymentMethodIdSales.set(
                        result.paymentMethods.data[0].id,
                    );
                }
            });
    }

    protected loadSalesHistory(): void {
        this.isLoadingSales.set(true);
        void this._ngxSpinnerService.show();

        this.loadSalesHistory$(
            this.pageIndexSales(),
            this.pageSizeSales(),
            this.searchSalesControl.value.trim(),
        )
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return of<SaleResponse>({
                        data: [],
                        total: 0,
                        page: this.pageIndexSales(),
                        limit: this.pageSizeSales(),
                    });
                }),
                finalize(() => {
                    this.isLoadingSales.set(false);
                    void this._ngxSpinnerService.hide();
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.salesHistoryList.set(response.data);
                this.totalRecordsSales.set(response.total);
            });
    }

    protected onSearchPaymentMethodsSales(term: string): void {
        this.selectorPageIndexSales.set(1);
        this.loadPaymentMethodsSales$(
            this.selectorPageIndexSales(),
            this.selectorPageSizeSales(),
            term,
        )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((res) => {
                this.paymentMethodsSales.set(res.data);
            });
    }

    protected onSearchInventorySales(term: string): void {
        this.selectorPageIndexSales.set(1);
        this.loadInventorySales$(
            this.selectorPageIndexSales(),
            this.selectorPageSizeSales(),
            term,
        )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((res) => {
                this.availableInventorySales.set(res.data);
            });
    }

    protected onPaymentMethodChangeSales(id: string): void {
        this.paymentMethodIdSales.set(id);
        this.previewResultSales.set(null);
    }

    protected addCartLineSales(): void {
        const key = this._nextCartKeySales++;
        this.cartLinesSales.update((lines) => [
            ...lines,
            { key, inventoryId: '', quantity: 1 },
        ]);
        this.previewResultSales.set(null);
    }

    protected removeCartLineSales(key: number): void {
        this.cartLinesSales.update((lines) =>
            lines.filter((line) => line.key !== key),
        );
        this.previewResultSales.set(null);
    }

    protected updateLineInventorySales(key: number, inventoryId: string): void {
        this.cartLinesSales.update((lines) =>
            lines.map((line) =>
                line.key === key ? { ...line, inventoryId } : line,
            ),
        );
        this.previewResultSales.set(null);
    }

    protected updateLineQuantitySales(
        key: number,
        rawQuantity: number | string,
    ): void {
        const quantity = Number(rawQuantity);
        this.cartLinesSales.update((lines) =>
            lines.map((line) =>
                line.key === key
                    ? {
                          ...line,
                          quantity: Number.isFinite(quantity) ? quantity : 1,
                      }
                    : line,
            ),
        );
        this.previewResultSales.set(null);
    }

    protected async runPreviewSale(): Promise<void> {
        const payload = this.buildValidatedPayloadSales();
        if (!payload) {
            return;
        }
        this.isSubmittingSales.set(true);
        void this._ngxSpinnerService.show();
        try {
            const response = await firstValueFrom(
                this.previewSale$(payload).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            this.previewResultSales.set(response);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.isSubmittingSales.set(false);
        }
    }

    protected async confirmSale(): Promise<void> {
        const payload = this.buildValidatedPayloadSales();
        if (!payload) {
            return;
        }
        const confirmed = await SwalAlertService.confirm(
            'Confirmar venta',
            'Se descontará el stock seleccionado del inventario y se registrará la venta. ¿Deseas continuar?',
            'Sí, registrar venta',
        );
        if (!confirmed) {
            return;
        }
        this.isSubmittingSales.set(true);
        void this._ngxSpinnerService.show();
        try {
            const created = await firstValueFrom(
                this.createSale$(payload).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            const totalFormatted = Number(created.total).toFixed(2);
            const discountFormatted = Number(created.totalDiscount).toFixed(2);
            void SwalAlertService.showSuccess(
                `Venta registrada por $ ${totalFormatted} (Descuento: $ ${discountFormatted}).`,
            );
            this.previewResultSales.set(null);
            this.cartLinesSales.set([
                { key: this._nextCartKeySales++, inventoryId: '', quantity: 1 },
            ]);
            this.pageIndexSales.set(1);
            this.loadInitialDataSales();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.isSubmittingSales.set(false);
        }
    }

    protected onPageChangeSales(nextPage: number): void {
        this.pageIndexSales.set(nextPage);
        this.loadSalesHistory();
    }

    protected onPageSizeChangeSales(nextSize: number): void {
        this.pageSizeSales.set(nextSize);
        this.pageIndexSales.set(1);
        this.loadSalesHistory();
    }

    private setupSearchSubscriptionsSales(): void {
        this.searchSalesControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexSales.set(1);
                this.loadSalesHistory();
            });
    }

    private buildValidatedPayloadSales(): {
        paymentMethodId: string;
        items: SaleItemInput[];
    } | null {
        if (!this.paymentMethodIdSales()) {
            void SwalAlertService.showWarning(
                'Selecciona un método de pago.',
            );
            return null;
        }
        const lines = this.cartLinesSales();
        if (lines.length === 0) {
            void SwalAlertService.showWarning(
                'Agrega al menos un producto al carrito.',
            );
            return null;
        }

        const seen = new Set<string>();
        const items: SaleItemInput[] = [];

        for (const line of lines) {
            if (!line.inventoryId) {
                void SwalAlertService.showWarning(
                    'Selecciona un producto en todas las filas del carrito.',
                );
                return null;
            }
            if (seen.has(line.inventoryId)) {
                void SwalAlertService.showWarning(
                    'No repitas el mismo lote en dos filas; ajusta la cantidad en una sola fila.',
                );
                return null;
            }
            if (!Number.isInteger(line.quantity) || line.quantity < 1) {
                void SwalAlertService.showWarning(
                    'Todas las cantidades deben ser enteros mayores a 0.',
                );
                return null;
            }
            seen.add(line.inventoryId);
            items.push({
                inventoryId: line.inventoryId,
                quantity: line.quantity,
            });
        }

        return {
            paymentMethodId: this.paymentMethodIdSales(),
            items,
        };
    }

    private loadInventorySales$(
        page: number,
        limit: number,
        search: string,
    ): Observable<InventoryResponse> {
        return this._inventoryService.findAll(
            page,
            limit,
            { onlyAvailable: true },
            search,
        );
    }

    private loadPaymentMethodsSales$(
        page: number,
        limit: number,
        search: string,
    ): Observable<PaymentMethodResponse> {
        return this._paymentMethodsService.findAll(
            page,
            limit,
            { isActive: true },
            search,
        );
    }

    private loadSalesHistory$(
        page: number,
        limit: number,
        search: string,
    ): Observable<SaleResponse> {
        return this._salesService.findAll(page, limit, search);
    }

    private previewSale$(payload: {
        paymentMethodId: string;
        items: SaleItemInput[];
    }): Observable<SalePreviewResult> {
        return this._salesService.preview(payload);
    }

    private createSale$(payload: {
        paymentMethodId: string;
        items: SaleItemInput[];
    }): Observable<Sale> {
        return this._salesService.create(payload);
    }
}
