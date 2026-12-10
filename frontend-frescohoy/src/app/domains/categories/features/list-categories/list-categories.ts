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
    Category,
    CategoryResponse,
    CategoryRow,
} from '@/app/core/categories/category.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    StatCard,
} from '@/app/core/utils/index.type';
import { CategoriesService } from '@/app/core/services/categories.service';
import { StatusEnum } from '@/app/core/utils/status.type';
import {
    STANDARD_DIALOG_CONFIG,
    TABLE_ACTION_CLASSES,
    buildStatusCellRender,
    formatLocaleDate,
} from '@/app/core/utils/table-render.utils';
import { ChangeStatusCategoryComponent } from '@/app/domains/categories/features/change-status-category/change-status-category';
import { CreateCategoryComponent } from '@/app/domains/categories/features/create-category/create-category';
import { EditCategoryComponent } from '@/app/domains/categories/features/edit-category/edit-category';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-categories',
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
    templateUrl: './list-categories.html',
    styleUrl: './list-categories.css',
})
export default class ListCategoriesComponent implements OnInit {
    private readonly _categoriesService = inject(CategoriesService);
    private readonly _matDialog = inject(MatDialog);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);

    readonly createButtonConfig: ButtonCustomType = {
        title: 'Nueva Categoría',
        icon: 'plus',
        class: 'flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700',
    };

    protected readonly isLoadingCategory = signal(false);
    protected readonly pageIndexCategory = signal(1);
    protected readonly pageSizeCategory = signal(10);
    protected readonly totalRecordsCategory = signal(0);
    protected readonly activeCountCategory = signal(0);
    protected readonly inactiveCountCategory = signal(0);

    protected readonly searchCategoryControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterCategoryForm = new FormGroup({
        status: new FormControl<string>('', { nonNullable: true }),
    });

    protected readonly statusCategoryOptions: CustomSelectOption[] = [
        { label: 'Activas', value: StatusEnum.ACTIVE },
        { label: 'Inactivas', value: StatusEnum.INACTIVE },
    ];

    protected readonly statCardsCategory = computed<StatCard[]>(() => [
        {
            title: 'Total Categorías',
            value: String(this.totalRecordsCategory()),
            subtext: 'Registros filtrados',
            svgIcon: 'tags',
            iconClass: 'text-emerald-600 dark:text-emerald-400',
            iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
        },
        {
            title: 'Activas en Página',
            value: String(this.activeCountCategory()),
            subtext: 'Disponibles en catálogo',
            svgIcon: 'circle-check',
            iconClass: 'text-sky-600 dark:text-sky-400',
            iconBgClass: 'bg-sky-50 dark:bg-sky-950/50',
        },
        {
            title: 'Inactivas en Página',
            value: String(this.inactiveCountCategory()),
            subtext: 'Suspendidas temporalmente',
            svgIcon: 'triangle-alert',
            iconClass: 'text-amber-600 dark:text-amber-400',
            iconBgClass: 'bg-amber-50 dark:bg-amber-950/50',
        },
    ]);

    protected readonly columnDefsCategory: ColumnDef<CategoryRow>[] = [
        {
            field: 'recordNumber',
            header: '#',
            headerClass: 'px-6 py-4 w-16',
            cellClass: 'px-6 py-4 font-semibold text-gray-500 dark:text-gray-400',
        },
        {
            field: 'name',
            header: 'Nombre',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 font-semibold text-gray-900 dark:text-gray-100',
        },
        {
            field: 'isActive',
            header: 'Estado',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4',
            cellRenderer: (row) =>
                buildStatusCellRender(row.isActive, 'Activa', 'Inactiva'),
        },
        {
            field: 'createdAt',
            header: 'Registro',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 text-gray-600 dark:text-gray-300',
            cellRenderer: (row) => ({
                text: formatLocaleDate(row.createdAt),
            }),
        },
    ];

    protected readonly dataSourceCategory = new MatTableDataSource<CategoryRow>(
        [],
    );

    ngOnInit(): void {
        this.setupSearchSubscriptionsCategory();
        this.loadInitialDataCategory();
    }

    protected loadInitialDataCategory(): void {
        this.loadCategories();
    }

    protected loadCategories(): void {
        const searchTerm = this.searchCategoryControl.value.trim();
        const statusFilter = this.filterCategoryForm.controls.status.value;
        const whereFilter: { isActive?: boolean } =
            statusFilter === StatusEnum.ACTIVE
                ? { isActive: true }
                : statusFilter === StatusEnum.INACTIVE
                  ? { isActive: false }
                  : {};

        this.isLoadingCategory.set(true);
        void this._ngxSpinnerService.show();

        this.loadCategories$(
            this.pageIndexCategory(),
            this.pageSizeCategory(),
            whereFilter,
            searchTerm,
        )
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return of<CategoryResponse>({
                        data: [],
                        total: 0,
                        page: this.pageIndexCategory(),
                        limit: this.pageSizeCategory(),
                    });
                }),
                finalize(() => {
                    this.isLoadingCategory.set(false);
                    void this._ngxSpinnerService.hide();
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                const offset =
                    (this.pageIndexCategory() - 1) * this.pageSizeCategory();
                const rows: CategoryRow[] = response.data.map(
                    (category, index) => ({
                        ...category,
                        recordNumber: offset + index + 1,
                        actions: [
                            {
                                label: 'Editar',
                                svgIcon: 'pencil',
                                class: TABLE_ACTION_CLASSES.edit,
                                action: () =>
                                    this.openEditCategoryModal(category),
                            },
                            {
                                label: category.isActive
                                    ? 'Desactivar'
                                    : 'Activar',
                                svgIcon: 'power',
                                class: TABLE_ACTION_CLASSES.status,
                                action: () =>
                                    this.openChangeStatusCategoryModal(
                                        category,
                                    ),
                            },
                            {
                                label: 'Eliminar',
                                svgIcon: 'trash-2',
                                class: TABLE_ACTION_CLASSES.delete,
                                action: () => void this.removeCategory(category),
                            },
                        ],
                    }),
                );

                this.dataSourceCategory.data = rows;
                this.totalRecordsCategory.set(response.total);
                this.activeCountCategory.set(
                    rows.filter((item) => item.isActive).length,
                );
                this.inactiveCountCategory.set(
                    rows.filter((item) => !item.isActive).length,
                );
            });
    }

    protected openCreateCategoryModal(): void {
        const dialogRef = this._matDialog.open(CreateCategoryComponent, {
            ...STANDARD_DIALOG_CONFIG,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Categoría creada.');
                    this.pageIndexCategory.set(1);
                    this.loadCategories();
                }
            });
    }

    protected openEditCategoryModal(category: Category): void {
        const dialogRef = this._matDialog.open(EditCategoryComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: category,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess(
                        'Categoría actualizada.',
                    );
                    this.loadCategories();
                }
            });
    }

    protected openChangeStatusCategoryModal(category: Category): void {
        const dialogRef = this._matDialog.open(ChangeStatusCategoryComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: category,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updated) => {
                if (updated) {
                    void SwalAlertService.showSuccess(
                        'Estado de categoría actualizado.',
                    );
                    this.loadCategories();
                }
            });
    }

    protected async removeCategory(category: Category): Promise<void> {
        const confirmed = await SwalAlertService.confirm(
            'Eliminar categoría',
            `¿Deseas eliminar "${category.name}"?`,
            'Sí, eliminar',
        );
        if (!confirmed) {
            return;
        }
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.removeCategory$(category.id).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            void SwalAlertService.showSuccess('Categoría eliminada.');
            this.pageIndexCategory.set(1);
            this.loadCategories();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected onPageChangeCategory(nextPage: number): void {
        this.pageIndexCategory.set(nextPage);
        this.loadCategories();
    }

    protected onPageSizeChangeCategory(nextSize: number): void {
        this.pageSizeCategory.set(nextSize);
        this.pageIndexCategory.set(1);
        this.loadCategories();
    }

    private setupSearchSubscriptionsCategory(): void {
        this.searchCategoryControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexCategory.set(1);
                this.loadCategories();
            });

        this.filterCategoryForm.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexCategory.set(1);
                this.loadCategories();
            });
    }

    private loadCategories$(
        page: number,
        limit: number,
        where: { isActive?: boolean },
        search: string,
    ): Observable<CategoryResponse> {
        return this._categoriesService.findAll(page, limit, where, search);
    }

    private removeCategory$(id: string): Observable<void> {
        return this._categoriesService.remove(id);
    }
}
