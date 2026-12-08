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
import { Router } from '@angular/router';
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
import type { CategoryResponse } from '@/app/core/inventory/category-service/category.types';
import type {
    Product,
    ProductResponse,
    ProductRow,
    ProductSummaryResponse,
} from '@/app/core/inventory/product-service/product.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    CustomSelectValue,
    StatCard,
} from '@/app/core/utils/index.type';
import { SessionService } from '@/app/core/auth/session.service';
import {
    getProductSummaryIcon,
    getProductSummaryIconBgClass,
    getProductSummaryIconClass,
} from '@/app/core/icons/summary-icons';
import { CategoryService } from '@/app/core/inventory/category-service/category.service';
import { ProductService } from '@/app/core/inventory/product-service/product.service';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';
import { ChangeStatusProductComponent } from '../change-status-product/change-status-product';
import { CreateEditProductComponent } from '../create-edit-product/create-edit-product';

@Component({
    selector: 'app-list-products',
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
    templateUrl: './list-products.html',
})
export default class ListProductsComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _matDialog = inject(MatDialog);
    private readonly _router = inject(Router);
    private readonly _sessionService = inject(SessionService);
    private readonly _productService = inject(ProductService);
    private readonly _categoryService = inject(CategoryService);

    protected readonly createProductButtonConfig: ButtonCustomType = {
        title: 'Nuevo Producto',
        icon: 'plus',
        class: 'rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700',
    };
    protected readonly isLoadingProducts = signal(false);
    protected readonly isLoadingCategoriesFilterProducts = signal(false);
    protected readonly pageIndexProducts = signal(1);
    protected readonly pageSizeProducts = signal(10);
    protected readonly pageIndexCategoriesFilterProducts = signal(1);
    protected readonly pageSizeCategoriesFilterProducts = signal(10);
    protected readonly totalRecordsProducts = signal(0);
    protected readonly productsList = signal<Product[]>([]);
    protected readonly summaryProductsList = signal<ProductSummaryResponse[]>(
        [],
    );
    protected readonly categoryOptionsFilterProducts = signal<
        CustomSelectOption[]
    >([]);
    private readonly categoryFilterSearchSubjectProducts =
        new Subject<string>();

    protected readonly searchProductsControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterProductsForm = new FormGroup({
        idCategory: new FormControl<CustomSelectValue>('', {
            nonNullable: true,
        }),
        isPerishable: new FormControl<CustomSelectValue>('', {
            nonNullable: true,
        }),
        isActive: new FormControl<CustomSelectValue>('', {
            nonNullable: true,
        }),
    });

    protected readonly statusOptionsProducts: CustomSelectOption[] = [
        { value: true, label: 'Activos' },
        { value: false, label: 'Inactivos' },
    ];

    protected readonly perishableOptionsProducts: CustomSelectOption[] = [
        { value: true, label: 'Perecederos' },
        { value: false, label: 'No perecederos' },
    ];

    protected readonly statCardsProducts = computed<StatCard[]>(() => {
        const summary = this.summaryProductsList();
        if (!summary.length) {
            return [];
        }
        return summary.map((item) => {
            const title = item.title?.trim() || 'RESUMEN';
            return {
                title,
                value: String(item.count ?? 0),
                subtext: item.description ?? '',
                svgIcon: getProductSummaryIcon(title),
                iconClass: getProductSummaryIconClass(title),
                iconBgClass: getProductSummaryIconBgClass(title),
            };
        });
    });

    protected readonly displayedColumnsProducts: string[] = [
        'recordNumber',
        'code',
        'name',
        'categoryName',
        'isPerishable',
        'unitMeasure',
        'basePrice',
        'isActive',
        'actions',
    ];

    protected readonly columnDefsProducts: ColumnDef<ProductRow>[] = [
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
            header: 'Código SKU',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.code,
                class: 'font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-400',
                svgIcon: 'package',
                iconClass:
                    'h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400',
            }),
        },
        {
            field: 'name',
            header: 'Producto',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.name,
                class: 'font-bold text-gray-900 dark:text-gray-100',
                secondaryText: row.description ?? '',
            }),
        },
        {
            field: 'categoryName',
            header: 'Categoría',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.category?.name ?? row.categoryName ?? '-',
                class: 'text-sm font-medium text-gray-700 dark:text-gray-300',
            }),
        },
        {
            field: 'isPerishable',
            header: 'Control',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: row.isPerishable ? 'Perecedero' : 'No perecedero',
                ngClass: row.isPerishable
                    ? 'rounded-full px-2.5 py-1 text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'rounded-full px-2.5 py-1 text-xs font-bold bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
            }),
        },
        {
            field: 'unitMeasure',
            header: 'Unidad Base',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => {
                const activePresentations =
                    row.productUnits?.filter((pu) => pu.isActive).length ?? 0;
                return {
                    text: row.unitMeasure ?? 'UND',
                    ngClass:
                        'rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700 dark:bg-zinc-800 dark:text-gray-300',
                    secondaryText: `${activePresentations} pres.`,
                };
            },
        },
        {
            field: 'basePrice',
            header: 'Precio Base',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: `$${Number(row.basePrice).toFixed(2)}`,
                class: 'font-extrabold text-gray-900 dark:text-gray-100',
            }),
        },
        {
            field: 'isActive',
            header: 'Estado',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: row.isActive ? 'Activo' : 'Inactivo',
                ngClass: row.isActive
                    ? 'rounded-full px-3 py-1 text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'rounded-full px-3 py-1 text-xs font-bold bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400',
            }),
        },
    ];

    protected readonly productsDataSource = computed(() => {
        const offset =
            (this.pageIndexProducts() - 1) * this.pageSizeProducts();
        const rows: ProductRow[] = this.productsList().map((product, index) => ({
            ...product,
            recordNumber: offset + index + 1,
            actions: [
                {
                    label: 'Presentaciones del producto',
                    svgIcon: 'boxes',
                    class: 'text-amber-600 dark:text-amber-400',
                    action: () => {
                        void this._router.navigate(
                            ['/inventory/product-unit/list-product-unit'],
                            { queryParams: { idProduct: product.id } },
                        );
                    },
                },
                {
                    label: 'Editar producto',
                    svgIcon: 'pencil',
                    class: 'text-blue-600 dark:text-blue-400',
                    action: () => {
                        this.openCreateEditProductModal(product);
                    },
                },
                {
                    label: product.isActive
                        ? 'Desactivar producto'
                        : 'Activar producto',
                    svgIcon: 'power',
                    class: product.isActive
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-600 dark:text-emerald-400',
                    action: () => {
                        this.openChangeStatusProductModal(product);
                    },
                },
            ],
        }));
        return new MatTableDataSource<ProductRow>(rows);
    });

    ngOnInit(): void {
        this.setupCategoryFilterSearchProducts();
        this.loadInitialCategoriesFilterProducts();
        this.loadInitialProducts();
        this.loadProductSearchValues();
    }

    protected onCategoryFilterSearchProducts(searchTerm: string): void {
        const trimmed = searchTerm.trim();
        if (trimmed.length >= 3 || trimmed.length === 0) {
            this.categoryFilterSearchSubjectProducts.next(trimmed);
        }
    }

    protected openCreateEditProductModal(product?: Product): void {
        const dialogRef = this._matDialog.open(CreateEditProductComponent, {
            width: '780px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: product ?? null,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((savedProduct) => {
                if (savedProduct) {
                    this.reloadProducts();
                }
            });
    }

    protected openChangeStatusProductModal(product: Product): void {
        const dialogRef = this._matDialog.open(ChangeStatusProductComponent, {
            width: '520px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: product,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updatedProduct) => {
                if (updatedProduct) {
                    this.reloadProducts();
                }
            });
    }

    protected handleProductsPageChange(page: number): void {
        this.pageIndexProducts.set(page);
        this.reloadProducts();
    }

    protected handleProductsPageSizeChange(limit: number): void {
        this.pageSizeProducts.set(limit);
        this.pageIndexProducts.set(1);
        this.reloadProducts();
    }

    protected clearProductsFilters(): void {
        this.searchProductsControl.setValue('');
        this.filterProductsForm.patchValue({
            idCategory: '',
            isPerishable: '',
            isActive: '',
        });
    }

    private loadInitialCategoriesFilterProducts(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.categoryOptionsFilterProducts.set([]);
            return;
        }
        this.isLoadingCategoriesFilterProducts.set(true);
        this.pageIndexCategoriesFilterProducts.set(1);
        this.loadCategoriesFilterProducts$(companyId, '')
            .pipe(
                catchError(() => EMPTY),
                finalize(() => {
                    this.isLoadingCategoriesFilterProducts.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.categoryOptionsFilterProducts.set(
                    response.data
                        .filter((cat) => Boolean(cat.id))
                        .map((cat) => ({
                            value: cat.id as string,
                            label: cat.name,
                        })),
                );
            });
    }

    private setupCategoryFilterSearchProducts(): void {
        this.categoryFilterSearchSubjectProducts
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                switchMap((searchTerm) => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.categoryOptionsFilterProducts.set([]);
                        return EMPTY;
                    }
                    this.isLoadingCategoriesFilterProducts.set(true);
                    this.pageIndexCategoriesFilterProducts.set(1);
                    return this.loadCategoriesFilterProducts$(
                        companyId,
                        searchTerm,
                    ).pipe(
                        catchError(() => EMPTY),
                        finalize(() => {
                            this.isLoadingCategoriesFilterProducts.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.categoryOptionsFilterProducts.set(
                    response.data
                        .filter((cat) => Boolean(cat.id))
                        .map((cat) => ({
                            value: cat.id as string,
                            label: cat.name,
                        })),
                );
            });
    }

    private loadInitialProducts(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearProductsState();
            return;
        }
        this.pageIndexProducts.set(1);
        this.reloadProducts();
    }

    private loadProductSearchValues(): void {
        merge(
            this.searchProductsControl.valueChanges.pipe(
                debounceTime(350),
                distinctUntilChanged(),
            ),
            this.filterProductsForm.valueChanges.pipe(debounceTime(150)),
        )
            .pipe(
                switchMap(() => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.clearProductsState();
                        return EMPTY;
                    }
                    this.isLoadingProducts.set(true);
                    this.pageIndexProducts.set(1);
                    return this.loadProducts$(companyId).pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingProducts.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.productsList.set(response.data);
                    this.totalRecordsProducts.set(response.total);
                },
            });
    }

    private reloadProducts(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearProductsState();
            return;
        }
        this.isLoadingProducts.set(true);
        forkJoin({
            products: this.loadProducts$(companyId),
            summary: this.loadProductsSummary$(),
        })
            .pipe(
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingProducts.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: ({ products, summary }) => {
                    this.productsList.set(products.data);
                    this.totalRecordsProducts.set(products.total);
                    this.summaryProductsList.set(summary);
                },
            });
    }

    private clearProductsState(): void {
        this.productsList.set([]);
        this.totalRecordsProducts.set(0);
        this.summaryProductsList.set([]);
    }

    private loadCategoriesFilterProducts$(
        companyId: string,
        searchTerm: string,
    ): Observable<CategoryResponse> {
        return this._categoryService.findAll(
            this.pageIndexCategoriesFilterProducts(),
            this.pageSizeCategoriesFilterProducts(),
            { idCompany: companyId },
            searchTerm,
            'name',
            'asc',
        );
    }

    private loadProducts$(companyId: string): Observable<ProductResponse> {
        const filters = this.filterProductsForm.getRawValue();
        const where: Record<string, unknown> = { idCompany: companyId };
        if (typeof filters.idCategory === 'string' && filters.idCategory) {
            where['idCategory'] = filters.idCategory;
        }
        if (typeof filters.isPerishable === 'boolean') {
            where['isPerishable'] = filters.isPerishable;
        }
        if (typeof filters.isActive === 'boolean') {
            where['isActive'] = filters.isActive;
        }
        return this._productService.findAll(
            this.pageIndexProducts(),
            this.pageSizeProducts(),
            where,
            this.searchProductsControl.value,
            'createdAt',
            'desc',
        );
    }

    private loadProductsSummary$(): Observable<ProductSummaryResponse[]> {
        return this._productService.getSummary();
    }
}
