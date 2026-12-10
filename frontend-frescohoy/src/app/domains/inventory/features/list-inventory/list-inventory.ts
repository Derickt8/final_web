import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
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
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    firstValueFrom,
    of,
    timeout,
} from 'rxjs';
import type {
    InventoryItem,
    InventoryResponse,
    InventoryRow,
} from '@/app/core/inventory/inventory.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    StatCard,
} from '@/app/core/utils/index.type';
import { InventoryService } from '@/app/core/services/inventory.service';
import {
    STANDARD_DIALOG_CONFIG,
    TABLE_ACTION_CLASSES,
    formatLocaleDate,
} from '@/app/core/utils/table-render.utils';
import { CreateInventoryComponent } from '@/app/domains/inventory/features/create-inventory/create-inventory';
import { EditInventoryComponent } from '@/app/domains/inventory/features/edit-inventory/edit-inventory';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-inventory',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        MatDialogModule,
        SearchCustomComponent,
        CustomSelectComponent,
        ButtonCreateCustomComponent,
        CardCustomComponent,
        TableCustomComponent,
        PaginatorComponent,
    ],
    templateUrl: './list-inventory.html',
    styleUrl: './list-inventory.css',
})
export default class ListInventoryComponent implements OnInit {
    private readonly _inventoryService = inject(InventoryService);
    private readonly _matDialog = inject(MatDialog);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);

    readonly createButtonConfig: ButtonCustomType = {
        title: 'Nuevo Lote',
        icon: 'plus',
        class: 'flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700',
    };

    protected readonly isLoadingInventory = signal(false);
    protected readonly pageIndexInventory = signal(1);
    protected readonly pageSizeInventory = signal(10);
    protected readonly totalRecordsInventory = signal(0);
    protected readonly totalStockInventory = signal(0);
    protected readonly urgentExpiryCountInventory = signal(0);

    protected readonly searchInventoryControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterInventoryForm = new FormGroup({
        availability: new FormControl<string>('', { nonNullable: true }),
    });

    protected readonly availabilityInventoryOptions: CustomSelectOption[] = [
        { label: 'Disponibles (Stock > 0)', value: 'AVAILABLE' },
    ];

    protected readonly statCardsInventory = computed<StatCard[]>(() => [
        {
            title: 'Total Lotes',
            value: String(this.totalRecordsInventory()),
            subtext: 'Ordenados por FEFO',
            svgIcon: 'warehouse',
            iconClass: 'text-emerald-600 dark:text-emerald-400',
            iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
        },
        {
            title: 'Unidades en Página',
            value: String(this.totalStockInventory()),
            subtext: 'Stock físico acumulado',
            svgIcon: 'package',
            iconClass: 'text-sky-600 dark:text-sky-400',
            iconBgClass: 'bg-sky-50 dark:bg-sky-950/50',
        },
        {
            title: 'Caducidad Pronta',
            value: String(this.urgentExpiryCountInventory()),
            subtext: 'Vencen en <= 3 días',
            svgIcon: 'triangle-alert',
            iconClass: 'text-amber-600 dark:text-amber-400',
            iconBgClass: 'bg-amber-50 dark:bg-amber-950/50',
        },
    ]);

    protected readonly columnDefsInventory: ColumnDef<InventoryRow>[] = [
        {
            field: 'recordNumber',
            header: '#',
            headerClass: 'px-6 py-4 w-16',
            cellClass: 'px-6 py-4 font-semibold text-gray-500 dark:text-gray-400',
        },
        {
            field: 'productId',
            header: 'Producto',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 font-semibold text-gray-900 dark:text-gray-100',
            cellRenderer: (row) => ({
                text: row.product.name,
                secondaryText: `$ ${Number(row.product.price).toFixed(2)}`,
            }),
        },
        {
            field: 'product',
            header: 'Categoría / Unidad',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 text-gray-600 dark:text-gray-300',
            cellRenderer: (row) => ({
                text: `${row.product.category.name} · ${row.product.unit.name}`,
            }),
        },
        {
            field: 'stock',
            header: 'Stock',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4',
            cellRenderer: (row) => ({
                text: String(row.stock),
                class:
                    row.stock > 0
                        ? 'font-bold text-gray-900 dark:text-gray-100'
                        : 'font-bold text-red-600 dark:text-red-400',
            }),
        },
        {
            field: 'expirationDate',
            header: 'Caducidad',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 text-gray-600 dark:text-gray-300',
            cellRenderer: (row) => ({
                text: row.expirationDate
                    ? formatLocaleDate(`${row.expirationDate}T00:00:00`)
                    : '—',
            }),
        },
        {
            field: 'daysToExpire',
            header: 'Prioridad',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4',
            cellRenderer: (row) => ({
                text: this.expiryLabelInventory(row),
                class: `inline-flex rounded-full px-3 py-1 text-xs font-bold ${this.expiryBadgeClassInventory(row)}`,
            }),
        },
    ];

    protected readonly dataSourceInventory =
        new MatTableDataSource<InventoryRow>([]);

    ngOnInit(): void {
        this.setupSearchSubscriptionsInventory();
        this.loadInitialDataInventory();
    }

    protected loadInitialDataInventory(): void {
        this.loadInventory();
    }

    protected loadInventory(): void {
        const searchTerm = this.searchInventoryControl.value.trim();
        const onlyAvailable =
            this.filterInventoryForm.controls.availability.value === 'AVAILABLE';

        this.isLoadingInventory.set(true);
        void this._ngxSpinnerService.show();

        this.loadInventory$(
            this.pageIndexInventory(),
            this.pageSizeInventory(),
            onlyAvailable ? { onlyAvailable: true } : {},
            searchTerm,
        )
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return of<InventoryResponse>({
                        data: [],
                        total: 0,
                        page: this.pageIndexInventory(),
                        limit: this.pageSizeInventory(),
                    });
                }),
                finalize(() => {
                    this.isLoadingInventory.set(false);
                    void this._ngxSpinnerService.hide();
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                const offset =
                    (this.pageIndexInventory() - 1) * this.pageSizeInventory();
                const rows: InventoryRow[] = response.data.map(
                    (item, index) => ({
                        ...item,
                        recordNumber: offset + index + 1,
                        actions: [
                            {
                                label: 'Editar',
                                svgIcon: 'pencil',
                                class: TABLE_ACTION_CLASSES.edit,
                                action: () =>
                                    this.openEditInventoryModal(item),
                            },
                            {
                                label: 'Eliminar',
                                svgIcon: 'trash-2',
                                class: TABLE_ACTION_CLASSES.delete,
                                action: () => void this.removeInventory(item),
                            },
                        ],
                    }),
                );

                this.dataSourceInventory.data = rows;
                this.totalRecordsInventory.set(response.total);
                this.totalStockInventory.set(
                    rows.reduce((sum, item) => sum + item.stock, 0),
                );
                this.urgentExpiryCountInventory.set(
                    rows.filter(
                        (item) =>
                            item.product.isPerishable &&
                            item.daysToExpire !== null &&
                            item.daysToExpire <= 3,
                    ).length,
                );
            });
    }

    protected openCreateInventoryModal(): void {
        const dialogRef = this._matDialog.open(CreateInventoryComponent, {
            ...STANDARD_DIALOG_CONFIG,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess(
                        'Lote registrado en inventario.',
                    );
                    this.pageIndexInventory.set(1);
                    this.loadInventory();
                }
            });
    }

    protected openEditInventoryModal(item: InventoryItem): void {
        const dialogRef = this._matDialog.open(EditInventoryComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: item,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess(
                        'Lote actualizado en inventario.',
                    );
                    this.loadInventory();
                }
            });
    }

    protected async removeInventory(item: InventoryItem): Promise<void> {
        const confirmed = await SwalAlertService.confirm(
            'Eliminar lote',
            `¿Deseas eliminar el lote de "${item.product.name}" (${item.stock} u.)?`,
            'Sí, eliminar',
        );
        if (!confirmed) {
            return;
        }
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.removeInventory$(item.id).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            void SwalAlertService.showSuccess('Lote eliminado.');
            this.pageIndexInventory.set(1);
            this.loadInventory();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected onPageChangeInventory(nextPage: number): void {
        this.pageIndexInventory.set(nextPage);
        this.loadInventory();
    }

    protected onPageSizeChangeInventory(nextSize: number): void {
        this.pageSizeInventory.set(nextSize);
        this.pageIndexInventory.set(1);
        this.loadInventory();
    }

    private expiryLabelInventory(item: InventoryItem): string {
        if (!item.product.isPerishable || item.daysToExpire === null) {
            return 'No perecible';
        }
        if (item.daysToExpire < 0) {
            return `Vencido (${Math.abs(item.daysToExpire)}d)`;
        }
        if (item.daysToExpire === 0) {
            return 'Vence hoy';
        }
        if (item.daysToExpire <= 3) {
            return `Pronta (${item.daysToExpire}d)`;
        }
        if (item.daysToExpire <= 7) {
            return `Media (${item.daysToExpire}d)`;
        }
        return `Normal (${item.daysToExpire}d)`;
    }

    private expiryBadgeClassInventory(item: InventoryItem): string {
        if (!item.product.isPerishable || item.daysToExpire === null) {
            return 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300';
        }
        if (item.daysToExpire <= 0) {
            return 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300';
        }
        if (item.daysToExpire <= 3) {
            return 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300';
        }
        if (item.daysToExpire <= 7) {
            return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
        }
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    }

    private setupSearchSubscriptionsInventory(): void {
        this.searchInventoryControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexInventory.set(1);
                this.loadInventory();
            });

        this.filterInventoryForm.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexInventory.set(1);
                this.loadInventory();
            });
    }

    private loadInventory$(
        page: number,
        limit: number,
        where: { onlyAvailable?: boolean },
        search: string,
    ): Observable<InventoryResponse> {
        return this._inventoryService.findAll(page, limit, where, search);
    }

    private removeInventory$(id: string): Observable<void> {
        return this._inventoryService.remove(id);
    }
}
