import type { Observable } from 'rxjs';
import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTableDataSource } from '@angular/material/table';
import {
    EMPTY,
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    forkJoin,
    switchMap,
} from 'rxjs';
import type {
    InventoryMovement,
    InventoryMovementResponse,
    InventoryMovementRow,
    OfferOrderSummaryResponse,
} from '@/app/core/inventory/inventory-movement-service/inventory-movement.types';
import type { ColumnDef, StatCard } from '@/app/core/utils/index.type';
import { SessionService } from '@/app/core/auth/session.service';
import {
    getOfferOrderSummaryIcon,
    getOfferOrderSummaryIconBgClass,
    getOfferOrderSummaryIconClass,
} from '@/app/core/icons/summary-icons';
import { InventoryMovementService } from '@/app/core/inventory/inventory-movement-service/inventory-movement.service';
import { formatBackendDateTime } from '@/app/core/utils/date-time.utils';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-offer-orders',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        MatIconModule,
        CardCustomComponent,
        SearchCustomComponent,
        TableCustomComponent,
        PaginatorComponent,
    ],
    templateUrl: './list-offer-orders.html',
})
export default class ListOfferOrdersComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _sessionService = inject(SessionService);
    private readonly _inventoryMovementService = inject(
        InventoryMovementService,
    );

    protected readonly isLoadingOfferOrders = signal(false);
    protected readonly pageIndexOfferOrders = signal(1);
    protected readonly pageSizeOfferOrders = signal(10);
    protected readonly totalRecordsOfferOrders = signal(0);
    protected readonly offerOrdersList = signal<InventoryMovement[]>([]);
    protected readonly summaryOfferOrdersList = signal<
        OfferOrderSummaryResponse[]
    >([]);

    protected readonly searchOfferOrdersControl = new FormControl<string>('', {
        nonNullable: true,
    });

    protected readonly statCardsOfferOrders = computed<StatCard[]>(() => {
        const summary = this.summaryOfferOrdersList();
        if (!summary.length) {
            return [];
        }
        return summary.map((item) => {
            const title = item.title?.trim() || 'RESUMEN';
            return {
                title,
                value: String(item.count ?? 0),
                subtext: item.description || '',
                svgIcon: getOfferOrderSummaryIcon(title),
                iconClass: getOfferOrderSummaryIconClass(title),
                iconBgClass: getOfferOrderSummaryIconBgClass(title),
            };
        });
    });

    protected readonly displayedColumnsOfferOrders: string[] = [
        'recordNumber',
        'user',
        'lot',
        'quantity',
        'appliedUnitPrice',
        'notes',
        'movementDate',
    ];

    protected readonly columnDefsOfferOrders: ColumnDef<InventoryMovementRow>[] =
        [
            {
                field: 'recordNumber',
                header: '#',
                headerClass: 'text-center w-14',
                cellClass: 'text-center font-mono text-xs text-gray-500',
                cellRenderer: (row) => ({
                    text: String(row.recordNumber),
                    class: 'font-mono text-xs font-bold text-gray-500',
                }),
            },
            {
                field: 'user',
                header: 'Cliente',
                headerClass: 'text-left',
                cellClass: 'text-left',
                cellRenderer: (row) => ({
                    text: row.user
                        ? `${row.user.firstName} ${row.user.lastName}`
                        : 'Cliente FrescoHoy',
                    class: 'font-bold text-gray-900 dark:text-gray-100',
                    secondaryText: row.user?.email ?? '',
                    svgIcon: 'user',
                    iconClass:
                        'h-6 w-6 shrink-0 text-blue-600 dark:text-blue-400',
                }),
            },
            {
                field: 'lot',
                header: 'Producto y Lote',
                headerClass: 'text-left',
                cellClass: 'text-left',
                cellRenderer: (row) => {
                    const discount =
                        row.lot?.liquidationOffer?.discountPercentage;
                    const discountLabel = discount ? ` · -${discount}%` : '';
                    return {
                        text: row.lot?.product?.name ?? '-',
                        class: 'font-semibold text-gray-900 dark:text-gray-100',
                        secondaryText: `Lote ${row.lot?.lotCode ?? '-'}${discountLabel}`,
                    };
                },
            },
            {
                field: 'quantity',
                header: 'Cantidad',
                headerClass: 'text-center',
                cellClass: 'text-center',
                cellRenderer: (row) => ({
                    text: `${row.quantity} uds`,
                    ngClass:
                        'rounded-full px-3 py-1 text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
                }),
            },
            {
                field: 'appliedUnitPrice',
                header: 'Total Cobrado',
                headerClass: 'text-right',
                cellClass: 'text-right',
                cellRenderer: (row) => {
                    const total = (
                        Number(row.appliedUnitPrice) * row.quantity
                    ).toFixed(2);
                    return {
                        text: `$${total}`,
                        class: 'font-extrabold text-emerald-700 dark:text-emerald-400',
                        secondaryText: `Unit. $${Number(row.appliedUnitPrice).toFixed(2)}`,
                    };
                },
            },
            {
                field: 'notes',
                header: 'Horario de Retiro',
                headerClass: 'text-center',
                cellClass: 'text-center',
                cellRenderer: (row) => {
                    const offer = row.lot?.liquidationOffer;
                    if (!offer) {
                        return {
                            text: 'Retiro en tienda',
                            class: 'text-xs text-gray-500',
                        };
                    }
                    return {
                        text: formatBackendDateTime(offer.pickupStartTime) ?? '-',
                        class: 'text-xs font-bold text-gray-800 dark:text-gray-200',
                        secondaryText: `Hasta ${formatBackendDateTime(offer.pickupEndTime) ?? '-'}`,
                    };
                },
            },
            {
                field: 'movementDate',
                header: 'Fecha de Compra',
                headerClass: 'text-center',
                cellClass: 'text-center',
                cellRenderer: (row) => ({
                    text: formatBackendDateTime(row.movementDate) ?? '-',
                    class: 'text-xs font-medium text-gray-600 dark:text-gray-300',
                    secondaryText: row.notes ?? '',
                }),
            },
        ];

    protected readonly offerOrdersDataSource = computed<
        MatTableDataSource<InventoryMovementRow>
    >(() => {
        const offset =
            (this.pageIndexOfferOrders() - 1) * this.pageSizeOfferOrders();
        const rows: InventoryMovementRow[] = this.offerOrdersList().map(
            (movement, index) => ({
                ...movement,
                recordNumber: offset + index + 1,
            }),
        );
        return new MatTableDataSource(rows);
    });

    ngOnInit(): void {
        this.loadInitialOfferOrdersData();
        this.loadOfferOrdersSearchValues();
    }

    protected handleOfferOrdersPageChange(page: number): void {
        this.pageIndexOfferOrders.set(page);
        this.fetchOfferOrdersPage();
    }

    protected handleOfferOrdersPageSizeChange(limit: number): void {
        this.pageSizeOfferOrders.set(limit);
        this.pageIndexOfferOrders.set(1);
        this.fetchOfferOrdersPage();
    }

    private loadInitialOfferOrdersData(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearOfferOrders();
            return;
        }
        this.pageIndexOfferOrders.set(1);
        this.isLoadingOfferOrders.set(true);
        forkJoin({
            orders: this.loadOfferOrders$(),
            summary: this.loadOfferOrdersSummary$(),
        })
            .pipe(
                takeUntilDestroyed(this._destroyRef),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingOfferOrders.set(false);
                }),
            )
            .subscribe(({ orders, summary }) => {
                this.offerOrdersList.set(orders.data);
                this.totalRecordsOfferOrders.set(orders.total);
                this.summaryOfferOrdersList.set(summary);
            });
    }

    private loadOfferOrdersSearchValues(): void {
        this.searchOfferOrdersControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap(() => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.clearOfferOrders();
                        return EMPTY;
                    }
                    this.pageIndexOfferOrders.set(1);
                    this.isLoadingOfferOrders.set(true);
                    return this.loadOfferOrders$().pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingOfferOrders.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.offerOrdersList.set(response.data);
                this.totalRecordsOfferOrders.set(response.total);
            });
    }

    private fetchOfferOrdersPage(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearOfferOrders();
            return;
        }
        this.isLoadingOfferOrders.set(true);
        this.loadOfferOrders$()
            .pipe(
                takeUntilDestroyed(this._destroyRef),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingOfferOrders.set(false);
                }),
            )
            .subscribe((response) => {
                this.offerOrdersList.set(response.data);
                this.totalRecordsOfferOrders.set(response.total);
            });
    }

    private clearOfferOrders(): void {
        this.offerOrdersList.set([]);
        this.totalRecordsOfferOrders.set(0);
        this.summaryOfferOrdersList.set([]);
    }

    private loadOfferOrders$(): Observable<InventoryMovementResponse> {
        return this._inventoryMovementService.findCompanyOfferOrders(
            this.pageIndexOfferOrders(),
            this.pageSizeOfferOrders(),
            this.searchOfferOrdersControl.value,
        );
    }

    private loadOfferOrdersSummary$(): Observable<OfferOrderSummaryResponse[]> {
        return this._inventoryMovementService.getOfferOrdersSummary();
    }
}
