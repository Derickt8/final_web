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
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTableDataSource } from '@angular/material/table';
import {
    EMPTY,
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    merge,
    switchMap,
} from 'rxjs';
import type {
    InventoryMovement,
    InventoryMovementResponse,
    InventoryMovementRow,
    MovementType,
} from '@/app/core/inventory/inventory-movement-service/inventory-movement.types';
import type {
    ColumnDef,
    CustomSelectOption,
} from '@/app/core/utils/index.type';
import { SessionService } from '@/app/core/auth/session.service';
import { InventoryMovementService } from '@/app/core/inventory/inventory-movement-service/inventory-movement.service';
import { formatBackendDateTime } from '@/app/core/utils/date-time.utils';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-inventory-movements',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        MatIconModule,
        SearchCustomComponent,
        CustomSelectComponent,
        TableCustomComponent,
        PaginatorComponent,
    ],
    templateUrl: './list-inventory-movements.html',
})
export default class ListInventoryMovementsComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _sessionService = inject(SessionService);
    private readonly _inventoryMovementService = inject(
        InventoryMovementService,
    );

    protected readonly isLoadingMovements = signal(false);
    protected readonly pageIndexMovements = signal(1);
    protected readonly pageSizeMovements = signal(10);
    protected readonly totalRecordsMovements = signal(0);
    protected readonly movementsList = signal<InventoryMovement[]>([]);

    protected readonly searchMovementsControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterMovementsForm = new FormGroup({
        movementType: new FormControl<MovementType | ''>('', {
            nonNullable: true,
        }),
    });

    protected readonly movementTypeOptions: CustomSelectOption[] = [
        { value: 'ENTRY', label: 'Ingreso de Lote' },
        { value: 'FEFO_SALE', label: 'Venta Normal' },
        { value: 'RESCUE_SALE', label: 'Venta en Oferta' },
        { value: 'EXPIRED_LOSS', label: 'Baja por Vencimiento' },
    ];

    protected readonly displayedColumnsMovements: string[] = [
        'recordNumber',
        'movementType',
        'lot',
        'quantity',
        'appliedUnitPrice',
        'movementDate',
        'notes',
    ];

    protected readonly columnDefsMovements: ColumnDef<InventoryMovementRow>[] = [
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
            field: 'movementType',
            header: 'Tipo',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: this.getMovementTypeLabel(row.movementType),
                ngClass: this.getMovementTypeBadgeClass(row.movementType),
            }),
        },
        {
            field: 'lot',
            header: 'Lote / Producto',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.lot?.lotCode ?? '-',
                class: 'font-bold text-gray-900 dark:text-gray-100',
                secondaryText: row.lot?.product?.name ?? '',
            }),
        },
        {
            field: 'quantity',
            header: 'Traza Stock',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: `${row.stockQuantityBefore} → ${row.stockQuantityAfter} uds`,
                class: 'font-bold text-gray-900 dark:text-gray-100',
                secondaryText: `Cantidad movida: ${row.quantity}`,
            }),
        },
        {
            field: 'appliedUnitPrice',
            header: 'Valor Unitario',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: `$${Number(row.appliedUnitPrice).toFixed(2)}`,
                class: 'font-bold text-emerald-700 dark:text-emerald-400',
            }),
        },
        {
            field: 'movementDate',
            header: 'Fecha y Actor',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: formatBackendDateTime(row.movementDate) ?? '-',
                class: 'text-xs font-semibold text-gray-800 dark:text-gray-200',
                secondaryText: row.user
                    ? `${row.user.firstName} ${row.user.lastName}`
                    : '',
            }),
        },
        {
            field: 'notes',
            header: 'Observación',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.notes || 'Sin observación',
                class: 'text-xs text-gray-600 dark:text-gray-300',
                expandable: (row.notes?.length ?? 0) > 60,
            }),
        },
    ];

    protected readonly movementsDataSource = computed(() => {
        const offset =
            (this.pageIndexMovements() - 1) * this.pageSizeMovements();
        const rows: InventoryMovementRow[] = this.movementsList().map(
            (movement, index) => ({
                ...movement,
                recordNumber: offset + index + 1,
            }),
        );
        return new MatTableDataSource<InventoryMovementRow>(rows);
    });

    ngOnInit(): void {
        this.loadInitialMovements();
        this.loadMovementSearchValues();
    }

    protected handleMovementsPageChange(page: number): void {
        this.pageIndexMovements.set(page);
        this.fetchMovementsPage();
    }

    protected handleMovementsPageSizeChange(limit: number): void {
        this.pageSizeMovements.set(limit);
        this.pageIndexMovements.set(1);
        this.fetchMovementsPage();
    }

    protected clearMovementsFilters(): void {
        this.searchMovementsControl.setValue('');
        this.filterMovementsForm.controls.movementType.setValue('');
    }

    private loadInitialMovements(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearMovementsState();
            return;
        }
        this.pageIndexMovements.set(1);
        this.fetchMovementsPage();
    }

    private loadMovementSearchValues(): void {
        merge(
            this.searchMovementsControl.valueChanges.pipe(
                debounceTime(350),
                distinctUntilChanged(),
            ),
            this.filterMovementsForm.valueChanges.pipe(debounceTime(150)),
        )
            .pipe(
                switchMap(() => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.clearMovementsState();
                        return EMPTY;
                    }
                    this.isLoadingMovements.set(true);
                    this.pageIndexMovements.set(1);
                    return this.loadMovements$().pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingMovements.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.movementsList.set(response.data);
                    this.totalRecordsMovements.set(response.total);
                },
            });
    }

    private fetchMovementsPage(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearMovementsState();
            return;
        }
        this.isLoadingMovements.set(true);
        this.loadMovements$()
            .pipe(
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingMovements.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.movementsList.set(response.data);
                    this.totalRecordsMovements.set(response.total);
                },
            });
    }

    private clearMovementsState(): void {
        this.movementsList.set([]);
        this.totalRecordsMovements.set(0);
    }

    private getMovementTypeLabel(movementType: MovementType): string {
        switch (movementType) {
            case 'ENTRY':
                return 'Ingreso';
            case 'FEFO_SALE':
                return 'Venta Normal';
            case 'RESCUE_SALE':
                return 'Venta en Oferta';
            case 'EXPIRED_LOSS':
                return 'Baja Vencido';
        }
    }

    private getMovementTypeBadgeClass(movementType: MovementType): string {
        const base = 'rounded-full px-3 py-1 text-xs font-bold';
        switch (movementType) {
            case 'ENTRY':
                return `${base} bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300`;
            case 'FEFO_SALE':
                return `${base} bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300`;
            case 'RESCUE_SALE':
                return `${base} bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300`;
            case 'EXPIRED_LOSS':
                return `${base} bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300`;
        }
    }

    private loadMovements$(): Observable<InventoryMovementResponse> {
        const movementType = this.filterMovementsForm.controls.movementType.value;
        const where = movementType ? { movementType } : {};
        return this._inventoryMovementService.findAll(
            this.pageIndexMovements(),
            this.pageSizeMovements(),
            where,
            this.searchMovementsControl.value,
            'movementDate',
            'desc',
        );
    }
}
