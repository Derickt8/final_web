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
    Product,
    ProductResponse,
    ProductRow,
} from '@/app/core/products/product.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    StatCard,
} from '@/app/core/utils/index.type';
import { ProductsService } from '@/app/core/services/products.service';
import { StatusEnum } from '@/app/core/utils/status.type';
import {
    STANDARD_DIALOG_CONFIG,
    TABLE_ACTION_CLASSES,
    buildStatusCellRender,
} from '@/app/core/utils/table-render.utils';
import { ChangeStatusProductComponent } from '@/app/domains/products/features/change-status-product/change-status-product';
import { CreateProductComponent } from '@/app/domains/products/features/create-product/create-product';
import { EditProductComponent } from '@/app/domains/products/features/edit-product/edit-product';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-products',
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
    templateUrl: './list-products.html',
    styleUrl: './list-products.css',
})
export default class ListProductsComponent implements OnInit {
    private readonly _productsService = inject(ProductsService);
    private readonly _matDialog = inject(MatDialog);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);

    readonly createButtonConfig: ButtonCustomType = {
        title: 'Nuevo Producto',
        icon: 'plus',
        class: 'flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700',
    };

    protected readonly isLoadingProduct = signal(false);
    protected readonly pageIndexProduct = signal(1);
    protected readonly pageSizeProduct = signal(10);
    protected readonly totalRecordsProduct = signal(0);
    protected readonly activeCountProduct = signal(0);
    protected readonly perishableCountProduct = signal(0);

    protected readonly searchProductControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterProductForm = new FormGroup({
        status: new FormControl<string>('', { nonNullable: true }),
    });

    protected readonly statusProductOptions: CustomSelectOption[] = [
        { label: 'Activos', value: StatusEnum.ACTIVE },
        { label: 'Inactivos', value: StatusEnum.INACTIVE },
    ];

    protected readonly statCardsProduct = computed<StatCard[]>(() => [
        {
            title: 'Total Productos',
            value: String(this.totalRecordsProduct()),
            subtext: 'Registros filtrados',
            svgIcon: 'package',
            iconClass: 'text-emerald-600 dark:text-emerald-400',
            iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
        },
        {
            title: 'Activos en Página',
            value: String(this.activeCountProduct()),
            subtext: 'Disponibles para venta',
            svgIcon: 'circle-check',
            iconClass: 'text-sky-600 dark:text-sky-400',
            iconBgClass: 'bg-sky-50 dark:bg-sky-950/50',
        },
        {
            title: 'Perecibles en Página',
            value: String(this.perishableCountProduct()),
            subtext: 'Control FEFO por caducidad',
            svgIcon: 'triangle-alert',
            iconClass: 'text-amber-600 dark:text-amber-400',
            iconBgClass: 'bg-amber-50 dark:bg-amber-950/50',
        },
    ]);

    protected readonly columnDefsProduct: ColumnDef<ProductRow>[] = [
        {
            field: 'recordNumber',
            header: '#',
            headerClass: 'px-6 py-4 w-16',
            cellClass: 'px-6 py-4 font-semibold text-gray-500 dark:text-gray-400',
        },
        {
            field: 'name',
            header: 'Producto',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 font-semibold text-gray-900 dark:text-gray-100',
            cellRenderer: (row) => ({
                text: row.name,
                secondaryText: row.description ?? undefined,
                secondaryClass:
                    'line-clamp-1 text-xs font-normal text-gray-500 dark:text-gray-400',
            }),
        },
        {
            field: 'categoryId',
            header: 'Categoría',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 text-gray-600 dark:text-gray-300',
            cellRenderer: (row) => ({ text: row.category.name }),
        },
        {
            field: 'unitId',
            header: 'Unidad',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 text-gray-600 dark:text-gray-300',
            cellRenderer: (row) => ({ text: row.unit.name }),
        },
        {
            field: 'price',
            header: 'Precio',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 font-bold text-gray-900 dark:text-gray-100',
            cellRenderer: (row) => ({
                text: `$ ${Number(row.price).toFixed(2)}`,
            }),
        },
        {
            field: 'isPerishable',
            header: 'Tipo',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4',
            cellRenderer: (row) => ({
                text: row.isPerishable ? 'Perecible' : 'No perecible',
                class: row.isPerishable
                    ? 'inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'inline-flex rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
            }),
        },
        {
            field: 'isActive',
            header: 'Estado',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4',
            cellRenderer: (row) => buildStatusCellRender(row.isActive),
        },
    ];

    protected readonly dataSourceProduct = new MatTableDataSource<ProductRow>(
        [],
    );

    ngOnInit(): void {
        this.setupSearchSubscriptionsProduct();
        this.loadInitialDataProduct();
    }

    protected loadInitialDataProduct(): void {
        this.loadProducts();
    }

    protected loadProducts(): void {
        const searchTerm = this.searchProductControl.value.trim();
        const statusFilter = this.filterProductForm.controls.status.value;
        const whereFilter: { isActive?: boolean } =
            statusFilter === StatusEnum.ACTIVE
                ? { isActive: true }
                : statusFilter === StatusEnum.INACTIVE
                  ? { isActive: false }
                  : {};

        this.isLoadingProduct.set(true);
        void this._ngxSpinnerService.show();

        this.loadProducts$(
            this.pageIndexProduct(),
            this.pageSizeProduct(),
            whereFilter,
            searchTerm,
        )
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return of<ProductResponse>({
                        data: [],
                        total: 0,
                        page: this.pageIndexProduct(),
                        limit: this.pageSizeProduct(),
                    });
                }),
                finalize(() => {
                    this.isLoadingProduct.set(false);
                    void this._ngxSpinnerService.hide();
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                const offset =
                    (this.pageIndexProduct() - 1) * this.pageSizeProduct();
                const rows: ProductRow[] = response.data.map(
                    (product, index) => ({
                        ...product,
                        recordNumber: offset + index + 1,
                        actions: [
                            {
                                label: 'Editar',
                                svgIcon: 'pencil',
                                class: TABLE_ACTION_CLASSES.edit,
                                action: () => this.openEditProductModal(product),
                            },
                            {
                                label: product.isActive
                                    ? 'Desactivar'
                                    : 'Activar',
                                svgIcon: 'power',
                                class: TABLE_ACTION_CLASSES.status,
                                action: () =>
                                    this.openChangeStatusProductModal(product),
                            },
                            {
                                label: 'Eliminar',
                                svgIcon: 'trash-2',
                                class: TABLE_ACTION_CLASSES.delete,
                                action: () => void this.removeProduct(product),
                            },
                        ],
                    }),
                );

                this.dataSourceProduct.data = rows;
                this.totalRecordsProduct.set(response.total);
                this.activeCountProduct.set(
                    rows.filter((item) => item.isActive).length,
                );
                this.perishableCountProduct.set(
                    rows.filter((item) => item.isPerishable).length,
                );
            });
    }

    protected openCreateProductModal(): void {
        const dialogRef = this._matDialog.open(CreateProductComponent, {
            ...STANDARD_DIALOG_CONFIG,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Producto creado.');
                    this.pageIndexProduct.set(1);
                    this.loadProducts();
                }
            });
    }

    protected openEditProductModal(product: Product): void {
        const dialogRef = this._matDialog.open(EditProductComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: product,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Producto actualizado.');
                    this.loadProducts();
                }
            });
    }

    protected openChangeStatusProductModal(product: Product): void {
        const dialogRef = this._matDialog.open(ChangeStatusProductComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: product,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updated) => {
                if (updated) {
                    void SwalAlertService.showSuccess(
                        'Estado del producto actualizado.',
                    );
                    this.loadProducts();
                }
            });
    }

    protected async removeProduct(product: Product): Promise<void> {
        const confirmed = await SwalAlertService.confirm(
            'Eliminar producto',
            `¿Deseas eliminar "${product.name}"?`,
            'Sí, eliminar',
        );
        if (!confirmed) {
            return;
        }
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.removeProduct$(product.id).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            void SwalAlertService.showSuccess('Producto eliminado.');
            this.pageIndexProduct.set(1);
            this.loadProducts();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected onPageChangeProduct(nextPage: number): void {
        this.pageIndexProduct.set(nextPage);
        this.loadProducts();
    }

    protected onPageSizeChangeProduct(nextSize: number): void {
        this.pageSizeProduct.set(nextSize);
        this.pageIndexProduct.set(1);
        this.loadProducts();
    }

    private setupSearchSubscriptionsProduct(): void {
        this.searchProductControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexProduct.set(1);
                this.loadProducts();
            });

        this.filterProductForm.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexProduct.set(1);
                this.loadProducts();
            });
    }

    private loadProducts$(
        page: number,
        limit: number,
        where: { isActive?: boolean },
        search: string,
    ): Observable<ProductResponse> {
        return this._productsService.findAll(page, limit, where, search);
    }

    private removeProduct$(id: string): Observable<void> {
        return this._productsService.remove(id);
    }
}
