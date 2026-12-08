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
    switchMap,
} from 'rxjs';
import type {
    InventoryMovement,
    InventoryMovementResponse,
    InventoryMovementRow,
} from '@/app/core/inventory/inventory-movement-service/inventory-movement.types';
import type { ColumnDef } from '@/app/core/utils/index.type';
import { SessionService } from '@/app/core/auth/session.service';
import { InventoryMovementService } from '@/app/core/inventory/inventory-movement-service/inventory-movement.service';
import { formatBackendDateTime } from '@/app/core/utils/date-time.utils';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-customer-rescues',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        MatIconModule,
        SearchCustomComponent,
        TableCustomComponent,
        PaginatorComponent,
    ],
    templateUrl: './list-customer-rescues.html',
})
export default class ListCustomerRescuesComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _sessionService = inject(SessionService);
    private readonly _inventoryMovementService = inject(
        InventoryMovementService,
    );

    protected readonly isLoadingRescues = signal(false);
    protected readonly pageIndexRescues = signal(1);
    protected readonly pageSizeRescues = signal(10);
    protected readonly totalRecordsRescues = signal(0);
    protected readonly customerRescues = signal<InventoryMovement[]>([]);

    protected readonly searchRescuesControl = new FormControl<string>('', {
        nonNullable: true,
    });

    protected readonly displayedColumnsRescues: string[] = [
        'recordNumber',
        'lot',
        'quantity',
        'appliedUnitPrice',
        'movementDate',
        'notes',
    ];

    protected readonly columnDefsRescues: ColumnDef<InventoryMovementRow>[] = [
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
            field: 'lot',
            header: 'Producto y Comercio',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.lot?.product?.name ?? '-',
                class: 'font-bold text-gray-900 dark:text-gray-100',
                secondaryText: `${row.lot?.company?.tradeName ?? 'FrescoHoy'} · Lote ${row.lot?.lotCode ?? ''}`,
                svgIcon: 'leaf',
                iconClass: 'h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400',
            }),
        },
        {
            field: 'quantity',
            header: 'Cantidad Comprada',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: `${row.quantity} ${row.lot?.product?.unitMeasure ?? 'uds'}`,
                class: 'font-bold text-gray-900 dark:text-gray-100',
            }),
        },
        {
            field: 'appliedUnitPrice',
            header: 'Total Pagado',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: `$${(Number(row.appliedUnitPrice) * row.quantity).toFixed(2)}`,
                class: 'font-extrabold text-emerald-700 dark:text-emerald-400',
                secondaryText: `$${Number(row.appliedUnitPrice).toFixed(2)} / ud`,
            }),
        },
        {
            field: 'movementDate',
            header: 'Fecha de Compra',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: formatBackendDateTime(row.movementDate) ?? '-',
                class: 'text-xs font-semibold text-gray-700 dark:text-gray-200',
            }),
        },
        {
            field: 'notes',
            header: 'Comprobante',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.notes || 'Compra FrescoHoy',
                class: 'text-xs text-gray-600 dark:text-gray-300',
            }),
        },
    ];

    protected readonly rescuesDataSource = computed(() => {
        const offset = (this.pageIndexRescues() - 1) * this.pageSizeRescues();
        const rows: InventoryMovementRow[] = this.customerRescues().map(
            (rescue, index) => ({
                ...rescue,
                recordNumber: offset + index + 1,
            }),
        );
        return new MatTableDataSource<InventoryMovementRow>(rows);
    });

    ngOnInit(): void {
        this.loadInitialCustomerRescues();
        this.loadRescuesSearchValues();
    }

    protected handleRescuesPageChange(page: number): void {
        this.pageIndexRescues.set(page);
        this.fetchRescuesPage();
    }

    protected handleRescuesPageSizeChange(limit: number): void {
        this.pageSizeRescues.set(limit);
        this.pageIndexRescues.set(1);
        this.fetchRescuesPage();
    }

    private loadInitialCustomerRescues(): void {
        if (!this._sessionService.user) {
            this.clearRescuesState();
            return;
        }
        this.pageIndexRescues.set(1);
        this.fetchRescuesPage();
    }

    private loadRescuesSearchValues(): void {
        this.searchRescuesControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap(() => {
                    if (!this._sessionService.user) {
                        this.clearRescuesState();
                        return EMPTY;
                    }
                    this.isLoadingRescues.set(true);
                    this.pageIndexRescues.set(1);
                    return this.loadCustomerRescues$().pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingRescues.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.customerRescues.set(response.data);
                    this.totalRecordsRescues.set(response.total);
                },
            });
    }

    private fetchRescuesPage(): void {
        if (!this._sessionService.user) {
            this.clearRescuesState();
            return;
        }
        this.isLoadingRescues.set(true);
        this.loadCustomerRescues$()
            .pipe(
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingRescues.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.customerRescues.set(response.data);
                    this.totalRecordsRescues.set(response.total);
                },
            });
    }

    private clearRescuesState(): void {
        this.customerRescues.set([]);
        this.totalRecordsRescues.set(0);
    }

    private loadCustomerRescues$(): Observable<InventoryMovementResponse> {
        return this._inventoryMovementService.findMyRescues(
            this.pageIndexRescues(),
            this.pageSizeRescues(),
            {},
            this.searchRescuesControl.value,
            'movementDate',
            'desc',
        );
    }
}
