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
import {
    EMPTY,
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    forkJoin,
    merge,
    switchMap,
} from 'rxjs';
import type {
    Category,
    CategoryResponse,
    CategoryRow,
    CategorySummaryResponse,
} from '@/app/core/inventory/category-service/category.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    CustomSelectValue,
    StatCard,
} from '@/app/core/utils/index.type';
import { SessionService } from '@/app/core/auth/session.service';
import {
    getCategorySummaryIcon,
    getCategorySummaryIconBgClass,
    getCategorySummaryIconClass,
} from '@/app/core/icons/summary-icons';
import { CategoryService } from '@/app/core/inventory/category-service/category.service';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';
import { ChangeStatusCategoryComponent } from '../change-status-category/change-status-category';
import { CreateEditCategoryComponent } from '../create-edit-category/create-edit-category';

@Component({
    selector: 'app-list-categories',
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
    templateUrl: './list-categories.html',
})
export default class ListCategoriesComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _matDialog = inject(MatDialog);
    private readonly _sessionService = inject(SessionService);
    private readonly _categoryService = inject(CategoryService);

    protected readonly createCategoryButtonConfig: ButtonCustomType = {
        title: 'Nueva Categoría',
        icon: 'plus',
        class: 'rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700',
    };
    protected readonly isLoadingCategories = signal(false);
    protected readonly pageIndexCategories = signal(1);
    protected readonly pageSizeCategories = signal(10);
    protected readonly totalRecordsCategories = signal(0);
    protected readonly categoriesList = signal<Category[]>([]);
    protected readonly summaryCategoriesList = signal<CategorySummaryResponse[]>(
        [],
    );

    protected readonly searchCategoriesControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterCategoriesForm = new FormGroup({
        isActive: new FormControl<CustomSelectValue>('', {
            nonNullable: true,
        }),
    });

    protected readonly statusOptionsCategories: CustomSelectOption[] = [
        { value: true, label: 'Activas' },
        { value: false, label: 'Inactivas' },
    ];

    protected readonly statCardsCategories = computed<StatCard[]>(() => {
        const summary = this.summaryCategoriesList();
        if (!summary.length) {
            return [];
        }
        return summary.map((item) => {
            const title = item.title?.trim() || 'RESUMEN';
            return {
                title,
                value: String(item.count ?? 0),
                subtext: item.description ?? '',
                svgIcon: getCategorySummaryIcon(title),
                iconClass: getCategorySummaryIconClass(title),
                iconBgClass: getCategorySummaryIconBgClass(title),
            };
        });
    });

    protected readonly displayedColumnsCategories: string[] = [
        'recordNumber',
        'code',
        'name',
        'isActive',
        'actions',
    ];

    protected readonly columnDefsCategories: ColumnDef<CategoryRow>[] = [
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
                svgIcon: 'tag',
                iconClass:
                    'h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400',
            }),
        },
        {
            field: 'name',
            header: 'Categoría',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.name,
                class: 'font-bold text-gray-900 dark:text-gray-100',
                secondaryText: this.stripHtmlTags(row.description),
            }),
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

    protected readonly categoriesDataSource = computed(() => {
        const offset =
            (this.pageIndexCategories() - 1) * this.pageSizeCategories();
        const rows: CategoryRow[] = this.categoriesList().map(
            (category, index) => ({
                ...category,
                recordNumber: offset + index + 1,
                actions: [
                    {
                        label: 'Editar categoría',
                        svgIcon: 'pencil',
                        class: 'text-blue-600 dark:text-blue-400',
                        action: () => {
                            this.openCreateEditCategoryModal(category);
                        },
                    },
                    {
                        label: category.isActive
                            ? 'Desactivar categoría'
                            : 'Activar categoría',
                        svgIcon: 'power',
                        class: category.isActive
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-600 dark:text-emerald-400',
                        action: () => {
                            this.openChangeStatusCategoryModal(category);
                        },
                    },
                ],
            }),
        );
        return new MatTableDataSource<CategoryRow>(rows);
    });

    ngOnInit(): void {
        this.loadInitialCategories();
        this.loadCategorySearchValues();
    }

    protected openCreateEditCategoryModal(category?: Category): void {
        const dialogRef = this._matDialog.open(CreateEditCategoryComponent, {
            width: '750px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: category ?? null,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((savedCategory) => {
                if (savedCategory) {
                    this.reloadCategories();
                }
            });
    }

    protected openChangeStatusCategoryModal(category: Category): void {
        const dialogRef = this._matDialog.open(ChangeStatusCategoryComponent, {
            width: '520px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: category,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updatedCategory) => {
                if (updatedCategory) {
                    this.reloadCategories();
                }
            });
    }

    protected handleCategoriesPageChange(page: number): void {
        this.pageIndexCategories.set(page);
        this.reloadCategories();
    }

    protected handleCategoriesPageSizeChange(limit: number): void {
        this.pageSizeCategories.set(limit);
        this.pageIndexCategories.set(1);
        this.reloadCategories();
    }

    protected clearCategoriesFilters(): void {
        this.searchCategoriesControl.setValue('');
        this.filterCategoriesForm.controls.isActive.setValue('');
    }

    private stripHtmlTags(value?: string | null): string {
        if (!value) {
            return '';
        }
        return value
            .replace(/<[^>]*>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    private loadInitialCategories(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearCategoriesState();
            return;
        }
        this.pageIndexCategories.set(1);
        this.reloadCategories();
    }

    private loadCategorySearchValues(): void {
        merge(
            this.searchCategoriesControl.valueChanges.pipe(
                debounceTime(350),
                distinctUntilChanged(),
            ),
            this.filterCategoriesForm.valueChanges.pipe(debounceTime(150)),
        )
            .pipe(
                switchMap(() => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.clearCategoriesState();
                        return EMPTY;
                    }
                    this.isLoadingCategories.set(true);
                    this.pageIndexCategories.set(1);
                    return this.loadCategories$(companyId).pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingCategories.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.categoriesList.set(response.data);
                    this.totalRecordsCategories.set(response.total);
                },
            });
    }

    private reloadCategories(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearCategoriesState();
            return;
        }
        this.isLoadingCategories.set(true);
        forkJoin({
            categories: this.loadCategories$(companyId),
            summary: this.loadCategorySummary$(),
        })
            .pipe(
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingCategories.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: ({ categories, summary }) => {
                    this.categoriesList.set(categories.data);
                    this.totalRecordsCategories.set(categories.total);
                    this.summaryCategoriesList.set(summary);
                },
            });
    }

    private clearCategoriesState(): void {
        this.categoriesList.set([]);
        this.totalRecordsCategories.set(0);
        this.summaryCategoriesList.set([]);
    }

    private loadCategories$(companyId: string): Observable<CategoryResponse> {
        const isActiveFilter =
            this.filterCategoriesForm.controls.isActive.value;
        const where: Record<string, unknown> = { idCompany: companyId };
        if (typeof isActiveFilter === 'boolean') {
            where['isActive'] = isActiveFilter;
        }
        return this._categoryService.findAll(
            this.pageIndexCategories(),
            this.pageSizeCategories(),
            where,
            this.searchCategoriesControl.value,
            'createdAt',
            'desc',
        );
    }

    private loadCategorySummary$(): Observable<CategorySummaryResponse[]> {
        return this._categoryService.getSummary();
    }
}
