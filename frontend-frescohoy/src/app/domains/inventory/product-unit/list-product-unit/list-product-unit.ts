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
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute } from '@angular/router';
import {
    EMPTY,
    Subject,
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    forkJoin,
    merge,
    switchMap,
} from 'rxjs';
import type { UnitResponse } from '@/app/core/administration/unit-service/unit.types';
import type { ProductResponse } from '@/app/core/inventory/product-service/product.types';
import type {
    ProductUnit,
    ProductUnitResponse,
    ProductUnitRow,
    ProductUnitSummaryResponse,
} from '@/app/core/inventory/product-unit-service/product-unit.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    CustomSelectValue,
    StatCard,
} from '@/app/core/utils/index.type';
import { UnitService } from '@/app/core/administration/unit-service/unit.service';
import { SessionService } from '@/app/core/auth/session.service';
import {
    getProductUnitSummaryIcon,
    getProductUnitSummaryIconBgClass,
    getProductUnitSummaryIconClass,
} from '@/app/core/icons/summary-icons';
import { ProductService } from '@/app/core/inventory/product-service/product.service';
import { ProductUnitService } from '@/app/core/inventory/product-unit-service/product-unit.service';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';
import { ChangeStatusProductUnitComponent } from '../change-status-product-unit/change-status-product-unit';
import { CreateEditProductUnitComponent } from '../create-edit-product-unit/create-edit-product-unit';

@Component({
    selector: 'app-list-product-unit',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        MatIconModule,
        ButtonCreateCustomComponent,
        CardCustomComponent,
        SearchCustomComponent,
        CustomSelectComponent,
        TableCustomComponent,
        PaginatorComponent,
    ],
    templateUrl: './list-product-unit.html',
})
export default class ListProductUnitComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _activatedRoute = inject(ActivatedRoute);
    private readonly _matDialog = inject(MatDialog);
    private readonly _sessionService = inject(SessionService);
    private readonly _productUnitService = inject(ProductUnitService);
    private readonly _productService = inject(ProductService);
    private readonly _unitService = inject(UnitService);

    protected readonly createProductUnitButtonConfig: ButtonCustomType = {
        title: 'Nueva Presentación',
        icon: 'plus',
        class: 'rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700',
    };
    protected readonly isLoadingProductUnits = signal(false);
    protected readonly isLoadingProductsFilter = signal(false);
    protected readonly isLoadingUnitsFilter = signal(false);
    protected readonly pageIndexProductUnits = signal(1);
    protected readonly pageSizeProductUnits = signal(10);
    protected readonly pageIndexProductsFilter = signal(1);
    protected readonly pageSizeProductsFilter = signal(10);
    protected readonly pageIndexUnitsFilter = signal(1);
    protected readonly pageSizeUnitsFilter = signal(10);
    protected readonly totalRecordsProductUnits = signal(0);
    protected readonly productUnitsList = signal<ProductUnit[]>([]);
    protected readonly summaryProductUnitsList = signal<
        ProductUnitSummaryResponse[]
    >([]);
    protected readonly productOptionsFilter = signal<CustomSelectOption[]>([]);
    protected readonly unitOptionsFilter = signal<CustomSelectOption[]>([]);
    private readonly productFilterSearchSubject = new Subject<string>();
    private readonly unitFilterSearchSubject = new Subject<string>();

    protected readonly searchProductUnitsControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterProductUnitsForm = new FormGroup({
        idProduct: new FormControl<CustomSelectValue>('', {
            nonNullable: true,
        }),
        idUnit: new FormControl<CustomSelectValue>('', {
            nonNullable: true,
        }),
        isActive: new FormControl<CustomSelectValue>('', {
            nonNullable: true,
        }),
    });

    protected readonly statusOptionsProductUnits: CustomSelectOption[] = [
        { value: true, label: 'Activas' },
        { value: false, label: 'Inactivas' },
    ];

    protected readonly statCardsProductUnits = computed<StatCard[]>(() => {
        const summary = this.summaryProductUnitsList();
        if (!summary.length) {
            return [];
        }
        return summary.map((item) => {
            const title = item.title?.trim() || 'RESUMEN';
            return {
                title,
                value: String(item.count ?? 0),
                subtext: item.description ?? '',
                svgIcon: getProductUnitSummaryIcon(title),
                iconClass: getProductUnitSummaryIconClass(title),
                iconBgClass: getProductUnitSummaryIconBgClass(title),
            };
        });
    });

    protected readonly displayedColumnsProductUnits: string[] = [
        'recordNumber',
        'code',
        'product',
        'name',
        'conversionFactor',
        'isPurchaseUnit',
        'isActive',
        'actions',
    ];

    protected readonly columnDefsProductUnits: ColumnDef<ProductUnitRow>[] = [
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
            field: 'code',
            header: 'Código',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.code,
                class: 'font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-400',
                svgIcon: 'boxes',
                iconClass:
                    'h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400',
            }),
        },
        {
            field: 'product',
            header: 'Producto',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.product?.name ?? '-',
                class: 'font-bold text-gray-900 dark:text-gray-100',
                secondaryText: row.product?.code ?? '',
            }),
        },
        {
            field: 'name',
            header: 'Presentación',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.name,
                class: 'font-semibold text-gray-900 dark:text-gray-100',
                secondaryText: row.unit
                    ? `${row.unit.name} (${row.unit.symbol})`
                    : '',
            }),
        },
        {
            field: 'conversionFactor',
            header: 'Equivalencia Exacta',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: row.isBaseUnit
                    ? 'Unidad Base (1)'
                    : `${row.conversionFactor} uds base`,
                ngClass: row.isBaseUnit
                    ? 'rounded-full px-2.5 py-1 text-xs font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'rounded-full px-2.5 py-1 text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
            }),
        },
        {
            field: 'isPurchaseUnit',
            header: 'Operación',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => {
                const roles: string[] = [];
                if (row.isPurchaseUnit) {
                    roles.push('Compra');
                }
                if (row.isSaleUnit) {
                    roles.push('Venta');
                }
                return {
                    text: roles.length > 0 ? roles.join(' · ') : 'Solo catálogo',
                    class: 'text-xs font-semibold text-gray-600 dark:text-gray-300',
                };
            },
        },
        {
            field: 'isActive',
            header: 'Estado',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: row.isActive ? 'Activa' : 'Inactiva',
                ngClass: row.isActive
                    ? 'rounded-full px-3 py-1 text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'rounded-full px-3 py-1 text-xs font-bold bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400',
            }),
        },
    ];

    protected readonly productUnitsDataSource = computed(() => {
        const offset =
            (this.pageIndexProductUnits() - 1) * this.pageSizeProductUnits();
        const rows: ProductUnitRow[] = this.productUnitsList().map(
            (productUnit, index) => ({
                ...productUnit,
                recordNumber: offset + index + 1,
                actions: [
                    {
                        label: 'Editar presentación',
                        svgIcon: 'pencil',
                        class: 'text-blue-600 dark:text-blue-400',
                        action: () => {
                            this.openCreateEditProductUnitModal(productUnit);
                        },
                    },
                    {
                        label: productUnit.isActive
                            ? 'Desactivar presentación'
                            : 'Activar presentación',
                        svgIcon: 'power',
                        class: productUnit.isActive
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-600 dark:text-emerald-400',
                        action: () => {
                            this.openChangeStatusProductUnitModal(productUnit);
                        },
                    },
                ],
            }),
        );
        return new MatTableDataSource<ProductUnitRow>(rows);
    });

    ngOnInit(): void {
        const initialIdProduct =
            this._activatedRoute.snapshot.queryParamMap.get('idProduct') ?? '';
        if (initialIdProduct) {
            this.filterProductUnitsForm.controls.idProduct.setValue(
                initialIdProduct,
                { emitEvent: false },
            );
        }
        this.setupProductFilterSearch();
        this.setupUnitFilterSearch();
        this.loadInitialProductsFilter();
        this.loadInitialUnitsFilter();
        this.loadInitialProductUnits();
        this.loadProductUnitSearchValues();
    }

    protected onProductFilterSearch(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.productFilterSearchSubject.next(trimmed);
        }
    }

    protected onUnitFilterSearch(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.unitFilterSearchSubject.next(trimmed);
        }
    }

    protected openCreateEditProductUnitModal(productUnit?: ProductUnit): void {
        const preselectedIdProduct =
            typeof this.filterProductUnitsForm.controls.idProduct.value ===
            'string'
                ? this.filterProductUnitsForm.controls.idProduct.value
                : '';
        const dialogRef = this._matDialog.open(
            CreateEditProductUnitComponent,
            {
                width: '780px',
                maxWidth: '95vw',
                maxHeight: '90vh',
                disableClose: true,
                autoFocus: false,
                restoreFocus: true,
                data: productUnit ?? { preselectedIdProduct },
            },
        );
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    this.reloadProductUnits();
                }
            });
    }

    protected openChangeStatusProductUnitModal(
        productUnit: ProductUnit,
    ): void {
        const dialogRef = this._matDialog.open(
            ChangeStatusProductUnitComponent,
            {
                width: '520px',
                maxWidth: '95vw',
                maxHeight: '90vh',
                disableClose: true,
                autoFocus: false,
                restoreFocus: true,
                data: productUnit,
            },
        );
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updated) => {
                if (updated) {
                    this.reloadProductUnits();
                }
            });
    }

    protected handleProductUnitsPageChange(page: number): void {
        this.pageIndexProductUnits.set(page);
        this.reloadProductUnits();
    }

    protected handleProductUnitsPageSizeChange(limit: number): void {
        this.pageSizeProductUnits.set(limit);
        this.pageIndexProductUnits.set(1);
        this.reloadProductUnits();
    }

    protected clearProductUnitsFilters(): void {
        this.searchProductUnitsControl.setValue('');
        this.filterProductUnitsForm.patchValue({
            idProduct: '',
            idUnit: '',
            isActive: '',
        });
    }

    private loadInitialProductsFilter(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.productOptionsFilter.set([]);
            return;
        }
        this.isLoadingProductsFilter.set(true);
        this.pageIndexProductsFilter.set(1);
        this.loadProductsFilter$(companyId, '')
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingProductsFilter.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.productOptionsFilter.set(
                    response.data
                        .filter((item) => Boolean(item.id))
                        .map((item) => ({
                            value: item.id as string,
                            label: `${item.code} - ${item.name}`,
                        })),
                );
            });
    }

    private setupProductFilterSearch(): void {
        this.productFilterSearchSubject
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.productOptionsFilter.set([]);
                        return EMPTY;
                    }
                    this.isLoadingProductsFilter.set(true);
                    this.pageIndexProductsFilter.set(1);
                    return this.loadProductsFilter$(companyId, searchTerm).pipe(
                        catchError(() => EMPTY),
                        finalize(() => {
                            this.isLoadingProductsFilter.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.productOptionsFilter.set(
                    response.data
                        .filter((item) => Boolean(item.id))
                        .map((item) => ({
                            value: item.id as string,
                            label: `${item.code} - ${item.name}`,
                        })),
                );
            });
    }

    private loadInitialUnitsFilter(): void {
        if (!this._sessionService.isAdmin) {
            this.unitOptionsFilter.set([]);
            return;
        }
        this.isLoadingUnitsFilter.set(true);
        this.pageIndexUnitsFilter.set(1);
        this.loadUnitsFilter$('')
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingUnitsFilter.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.unitOptionsFilter.set(
                    response.data
                        .filter((item) => Boolean(item.id))
                        .map((item) => ({
                            value: item.id as string,
                            label: `${item.name} (${item.symbol})`,
                        })),
                );
            });
    }

    private setupUnitFilterSearch(): void {
        this.unitFilterSearchSubject
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    if (!this._sessionService.isAdmin) {
                        this.unitOptionsFilter.set([]);
                        return EMPTY;
                    }
                    this.isLoadingUnitsFilter.set(true);
                    this.pageIndexUnitsFilter.set(1);
                    return this.loadUnitsFilter$(searchTerm).pipe(
                        catchError(() => EMPTY),
                        finalize(() => {
                            this.isLoadingUnitsFilter.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.unitOptionsFilter.set(
                    response.data
                        .filter((item) => Boolean(item.id))
                        .map((item) => ({
                            value: item.id as string,
                            label: `${item.name} (${item.symbol})`,
                        })),
                );
            });
    }

    private loadInitialProductUnits(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearProductUnitsState();
            return;
        }
        this.pageIndexProductUnits.set(1);
        this.reloadProductUnits();
    }

    private loadProductUnitSearchValues(): void {
        merge(
            this.searchProductUnitsControl.valueChanges.pipe(
                debounceTime(350),
                distinctUntilChanged(),
            ),
            this.filterProductUnitsForm.valueChanges.pipe(debounceTime(150)),
        )
            .pipe(
                switchMap(() => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.clearProductUnitsState();
                        return EMPTY;
                    }
                    this.isLoadingProductUnits.set(true);
                    this.pageIndexProductUnits.set(1);
                    return this.loadProductUnits$().pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingProductUnits.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.productUnitsList.set(response.data);
                    this.totalRecordsProductUnits.set(response.total);
                },
            });
    }

    private reloadProductUnits(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearProductUnitsState();
            return;
        }
        this.isLoadingProductUnits.set(true);
        forkJoin({
            productUnits: this.loadProductUnits$(),
            summary: this.loadProductUnitsSummary$(),
        })
            .pipe(
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingProductUnits.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: ({ productUnits, summary }) => {
                    this.productUnitsList.set(productUnits.data);
                    this.totalRecordsProductUnits.set(productUnits.total);
                    this.summaryProductUnitsList.set(summary);
                },
            });
    }

    private clearProductUnitsState(): void {
        this.productUnitsList.set([]);
        this.totalRecordsProductUnits.set(0);
        this.summaryProductUnitsList.set([]);
    }

    private loadProductsFilter$(
        companyId: string,
        searchTerm: string,
    ): Observable<ProductResponse> {
        return this._productService.findAll(
            this.pageIndexProductsFilter(),
            this.pageSizeProductsFilter(),
            { idCompany: companyId },
            searchTerm,
            'name',
            'asc',
        );
    }

    private loadUnitsFilter$(searchTerm: string): Observable<UnitResponse> {
        return this._unitService.findAll(
            this.pageIndexUnitsFilter(),
            this.pageSizeUnitsFilter(),
            {},
            searchTerm,
            'name',
            'asc',
        );
    }

    private loadProductUnits$(): Observable<ProductUnitResponse> {
        const filters = this.filterProductUnitsForm.getRawValue();
        const where: Record<string, unknown> = {};
        if (typeof filters.idProduct === 'string' && filters.idProduct) {
            where['idProduct'] = filters.idProduct;
        }
        if (typeof filters.idUnit === 'string' && filters.idUnit) {
            where['idUnit'] = filters.idUnit;
        }
        if (typeof filters.isActive === 'boolean') {
            where['isActive'] = filters.isActive;
        }
        return this._productUnitService.findAll(
            this.pageIndexProductUnits(),
            this.pageSizeProductUnits(),
            where,
            this.searchProductUnitsControl.value,
            'createdAt',
            'desc',
        );
    }

    private loadProductUnitsSummary$(): Observable<ProductUnitSummaryResponse[]> {
        return this._productUnitService.getSummary();
    }
}
