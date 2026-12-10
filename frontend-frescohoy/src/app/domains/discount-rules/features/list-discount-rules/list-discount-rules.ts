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
    DiscountRule,
    DiscountRuleResponse,
    DiscountRuleRow,
} from '@/app/core/discount-rules/discount-rule.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    StatCard,
} from '@/app/core/utils/index.type';
import { DiscountRulesService } from '@/app/core/services/discount-rules.service';
import { StatusEnum } from '@/app/core/utils/status.type';
import {
    STANDARD_DIALOG_CONFIG,
    TABLE_ACTION_CLASSES,
    buildStatusCellRender,
} from '@/app/core/utils/table-render.utils';
import { ChangeStatusDiscountRuleComponent } from '@/app/domains/discount-rules/features/change-status-discount-rule/change-status-discount-rule';
import { CreateDiscountRuleComponent } from '@/app/domains/discount-rules/features/create-discount-rule/create-discount-rule';
import { EditDiscountRuleComponent } from '@/app/domains/discount-rules/features/edit-discount-rule/edit-discount-rule';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-discount-rules',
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
    templateUrl: './list-discount-rules.html',
    styleUrl: './list-discount-rules.css',
})
export default class ListDiscountRulesComponent implements OnInit {
    private readonly _discountRulesService = inject(DiscountRulesService);
    private readonly _matDialog = inject(MatDialog);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);

    readonly createButtonConfig: ButtonCustomType = {
        title: 'Nueva Regla',
        icon: 'plus',
        class: 'flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700',
    };

    protected readonly isLoadingDiscountRule = signal(false);
    protected readonly pageIndexDiscountRule = signal(1);
    protected readonly pageSizeDiscountRule = signal(10);
    protected readonly totalRecordsDiscountRule = signal(0);
    protected readonly activeCountDiscountRule = signal(0);
    protected readonly expiryRuleCountDiscountRule = signal(0);

    protected readonly searchDiscountRuleControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterDiscountRuleForm = new FormGroup({
        status: new FormControl<string>('', { nonNullable: true }),
    });

    protected readonly statusDiscountRuleOptions: CustomSelectOption[] = [
        { label: 'Activas', value: StatusEnum.ACTIVE },
        { label: 'Inactivas', value: StatusEnum.INACTIVE },
    ];

    protected readonly statCardsDiscountRule = computed<StatCard[]>(() => [
        {
            title: 'Total Reglas',
            value: String(this.totalRecordsDiscountRule()),
            subtext: 'Registros filtrados',
            svgIcon: 'percent',
            iconClass: 'text-emerald-600 dark:text-emerald-400',
            iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
        },
        {
            title: 'Activas en Página',
            value: String(this.activeCountDiscountRule()),
            subtext: 'Evaluadas en el simulador',
            svgIcon: 'circle-check',
            iconClass: 'text-sky-600 dark:text-sky-400',
            iconBgClass: 'bg-sky-50 dark:bg-sky-950/50',
        },
        {
            title: 'Por Caducidad',
            value: String(this.expiryRuleCountDiscountRule()),
            subtext: 'Rescate anti-merma',
            svgIcon: 'triangle-alert',
            iconClass: 'text-amber-600 dark:text-amber-400',
            iconBgClass: 'bg-amber-50 dark:bg-amber-950/50',
        },
    ]);

    protected readonly columnDefsDiscountRule: ColumnDef<DiscountRuleRow>[] = [
        {
            field: 'recordNumber',
            header: '#',
            headerClass: 'px-6 py-4 w-16',
            cellClass: 'px-6 py-4 font-semibold text-gray-500 dark:text-gray-400',
        },
        {
            field: 'name',
            header: 'Regla',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 font-semibold text-gray-900 dark:text-gray-100',
        },
        {
            field: 'discountPercent',
            header: 'Descuento',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4',
            cellRenderer: (row) => ({
                text: `-${Number(row.discountPercent).toFixed(2)}%`,
                class: 'inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
            }),
        },
        {
            field: 'categoryId',
            header: 'Condiciones',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4 text-xs text-gray-600 dark:text-gray-300',
            cellRenderer: (row) => ({
                text: this.formatConditionsDiscountRule(row),
            }),
        },
        {
            field: 'isActive',
            header: 'Estado',
            headerClass: 'px-6 py-4',
            cellClass: 'px-6 py-4',
            cellRenderer: (row) =>
                buildStatusCellRender(row.isActive, 'Activa', 'Inactiva'),
        },
    ];

    protected readonly dataSourceDiscountRule =
        new MatTableDataSource<DiscountRuleRow>([]);

    ngOnInit(): void {
        this.setupSearchSubscriptionsDiscountRule();
        this.loadInitialDataDiscountRule();
    }

    protected loadInitialDataDiscountRule(): void {
        this.loadDiscountRules();
    }

    protected loadDiscountRules(): void {
        const searchTerm = this.searchDiscountRuleControl.value.trim();
        const statusFilter =
            this.filterDiscountRuleForm.controls.status.value;
        const whereFilter: { isActive?: boolean } =
            statusFilter === StatusEnum.ACTIVE
                ? { isActive: true }
                : statusFilter === StatusEnum.INACTIVE
                  ? { isActive: false }
                  : {};

        this.isLoadingDiscountRule.set(true);
        void this._ngxSpinnerService.show();

        this.loadDiscountRules$(
            this.pageIndexDiscountRule(),
            this.pageSizeDiscountRule(),
            whereFilter,
            searchTerm,
        )
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return of<DiscountRuleResponse>({
                        data: [],
                        total: 0,
                        page: this.pageIndexDiscountRule(),
                        limit: this.pageSizeDiscountRule(),
                    });
                }),
                finalize(() => {
                    this.isLoadingDiscountRule.set(false);
                    void this._ngxSpinnerService.hide();
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                const offset =
                    (this.pageIndexDiscountRule() - 1) *
                    this.pageSizeDiscountRule();
                const rows: DiscountRuleRow[] = response.data.map(
                    (rule, index) => ({
                        ...rule,
                        recordNumber: offset + index + 1,
                        actions: [
                            {
                                label: 'Editar',
                                svgIcon: 'pencil',
                                class: TABLE_ACTION_CLASSES.edit,
                                action: () =>
                                    this.openEditDiscountRuleModal(rule),
                            },
                            {
                                label: rule.isActive
                                    ? 'Desactivar'
                                    : 'Activar',
                                svgIcon: 'power',
                                class: TABLE_ACTION_CLASSES.status,
                                action: () =>
                                    this.openChangeStatusDiscountRuleModal(
                                        rule,
                                    ),
                            },
                            {
                                label: 'Eliminar',
                                svgIcon: 'trash-2',
                                class: TABLE_ACTION_CLASSES.delete,
                                action: () => void this.removeDiscountRule(rule),
                            },
                        ],
                    }),
                );

                this.dataSourceDiscountRule.data = rows;
                this.totalRecordsDiscountRule.set(response.total);
                this.activeCountDiscountRule.set(
                    rows.filter((item) => item.isActive).length,
                );
                this.expiryRuleCountDiscountRule.set(
                    rows.filter((item) => item.maxDaysToExpire !== null).length,
                );
            });
    }

    protected openCreateDiscountRuleModal(): void {
        const dialogRef = this._matDialog.open(CreateDiscountRuleComponent, {
            ...STANDARD_DIALOG_CONFIG,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Regla creada.');
                    this.pageIndexDiscountRule.set(1);
                    this.loadDiscountRules();
                }
            });
    }

    protected openEditDiscountRuleModal(rule: DiscountRule): void {
        const dialogRef = this._matDialog.open(EditDiscountRuleComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: rule,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Regla actualizada.');
                    this.loadDiscountRules();
                }
            });
    }

    protected openChangeStatusDiscountRuleModal(rule: DiscountRule): void {
        const dialogRef = this._matDialog.open(
            ChangeStatusDiscountRuleComponent,
            {
                ...STANDARD_DIALOG_CONFIG,
                data: rule,
            },
        );
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updated) => {
                if (updated) {
                    void SwalAlertService.showSuccess(
                        'Estado de la regla actualizado.',
                    );
                    this.loadDiscountRules();
                }
            });
    }

    protected async removeDiscountRule(rule: DiscountRule): Promise<void> {
        const confirmed = await SwalAlertService.confirm(
            'Eliminar regla',
            `¿Deseas eliminar "${rule.name}"?`,
            'Sí, eliminar',
        );
        if (!confirmed) {
            return;
        }
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.removeDiscountRule$(rule.id).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            void SwalAlertService.showSuccess('Regla eliminada.');
            this.pageIndexDiscountRule.set(1);
            this.loadDiscountRules();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected onPageChangeDiscountRule(nextPage: number): void {
        this.pageIndexDiscountRule.set(nextPage);
        this.loadDiscountRules();
    }

    protected onPageSizeChangeDiscountRule(nextSize: number): void {
        this.pageSizeDiscountRule.set(nextSize);
        this.pageIndexDiscountRule.set(1);
        this.loadDiscountRules();
    }

    private formatConditionsDiscountRule(rule: DiscountRule): string {
        const list: string[] = [];
        if (rule.category) {
            list.push(`Categoría: ${rule.category.name}`);
        }
        if (rule.unit) {
            list.push(`Unidad: ${rule.unit.name}`);
        }
        if (rule.paymentMethod) {
            list.push(`Pago: ${rule.paymentMethod.name}`);
        }
        if (rule.minQuantity !== null) {
            list.push(`Mín. cant: ${rule.minQuantity}`);
        }
        if (rule.maxDaysToExpire !== null) {
            list.push(`Caduca <= ${rule.maxDaysToExpire}d`);
        }
        return list.length > 0 ? list.join(' · ') : 'Aplica a todos';
    }

    private setupSearchSubscriptionsDiscountRule(): void {
        this.searchDiscountRuleControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexDiscountRule.set(1);
                this.loadDiscountRules();
            });

        this.filterDiscountRuleForm.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexDiscountRule.set(1);
                this.loadDiscountRules();
            });
    }

    private loadDiscountRules$(
        page: number,
        limit: number,
        where: { isActive?: boolean },
        search: string,
    ): Observable<DiscountRuleResponse> {
        return this._discountRulesService.findAll(page, limit, where, search);
    }

    private removeDiscountRule$(id: string): Observable<void> {
        return this._discountRulesService.remove(id);
    }
}
