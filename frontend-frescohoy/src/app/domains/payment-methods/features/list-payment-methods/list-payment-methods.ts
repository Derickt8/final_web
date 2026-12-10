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
    PaymentMethod,
    PaymentMethodResponse,
    PaymentMethodRow,
} from '@/app/core/payment-methods/payment-method.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    StatCard,
} from '@/app/core/utils/index.type';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { StatusEnum } from '@/app/core/utils/status.type';
import {
    STANDARD_DIALOG_CONFIG,
    TABLE_ACTION_CLASSES,
    buildStatusCellRender,
    formatLocaleDate,
} from '@/app/core/utils/table-render.utils';
import { ChangeStatusPaymentMethodComponent } from '@/app/domains/payment-methods/features/change-status-payment-method/change-status-payment-method';
import { CreatePaymentMethodComponent } from '@/app/domains/payment-methods/features/create-payment-method/create-payment-method';
import { EditPaymentMethodComponent } from '@/app/domains/payment-methods/features/edit-payment-method/edit-payment-method';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-payment-methods',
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
    templateUrl: './list-payment-methods.html',
    styleUrl: './list-payment-methods.css',
})
export default class ListPaymentMethodsComponent implements OnInit {
    private readonly _paymentMethodsService = inject(PaymentMethodsService);
    private readonly _matDialog = inject(MatDialog);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);

    readonly createButtonConfig: ButtonCustomType = {
        title: 'Nuevo Método',
        icon: 'plus',
        class: 'flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700',
    };

    protected readonly isLoadingPaymentMethod = signal(false);
    protected readonly pageIndexPaymentMethod = signal(1);
    protected readonly pageSizePaymentMethod = signal(10);
    protected readonly totalRecordsPaymentMethod = signal(0);
    protected readonly activeCountPaymentMethod = signal(0);
    protected readonly inactiveCountPaymentMethod = signal(0);

    protected readonly searchPaymentMethodControl = new FormControl<string>(
        '',
        { nonNullable: true },
    );
    protected readonly filterPaymentMethodForm = new FormGroup({
        status: new FormControl<string>('', { nonNullable: true }),
    });

    protected readonly statusPaymentMethodOptions: CustomSelectOption[] = [
        { label: 'Activos', value: StatusEnum.ACTIVE },
        { label: 'Inactivos', value: StatusEnum.INACTIVE },
    ];

    protected readonly statCardsPaymentMethod = computed<StatCard[]>(() => [
        {
            title: 'Total Métodos',
            value: String(this.totalRecordsPaymentMethod()),
            subtext: 'Registros filtrados',
            svgIcon: 'credit-card',
            iconClass: 'text-emerald-600 dark:text-emerald-400',
            iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
        },
        {
            title: 'Activos en Página',
            value: String(this.activeCountPaymentMethod()),
            subtext: 'Habilitados en POS',
            svgIcon: 'circle-check',
            iconClass: 'text-sky-600 dark:text-sky-400',
            iconBgClass: 'bg-sky-50 dark:bg-sky-950/50',
        },
        {
            title: 'Inactivos en Página',
            value: String(this.inactiveCountPaymentMethod()),
            subtext: 'Suspendidos temporalmente',
            svgIcon: 'triangle-alert',
            iconClass: 'text-amber-600 dark:text-amber-400',
            iconBgClass: 'bg-amber-50 dark:bg-amber-950/50',
        },
    ]);

    protected readonly columnDefsPaymentMethod: ColumnDef<PaymentMethodRow>[] =
        [
            {
                field: 'recordNumber',
                header: '#',
                headerClass: 'px-6 py-4 w-16',
                cellClass:
                    'px-6 py-4 font-semibold text-gray-500 dark:text-gray-400',
            },
            {
                field: 'name',
                header: 'Nombre',
                headerClass: 'px-6 py-4',
                cellClass:
                    'px-6 py-4 font-semibold text-gray-900 dark:text-gray-100',
            },
            {
                field: 'isActive',
                header: 'Estado',
                headerClass: 'px-6 py-4',
                cellClass: 'px-6 py-4',
                cellRenderer: (row) =>
                    buildStatusCellRender(row.isActive, 'Activo', 'Inactivo'),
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

    protected readonly dataSourcePaymentMethod =
        new MatTableDataSource<PaymentMethodRow>([]);

    ngOnInit(): void {
        this.setupSearchSubscriptionsPaymentMethod();
        this.loadInitialDataPaymentMethod();
    }

    protected loadInitialDataPaymentMethod(): void {
        this.loadPaymentMethods();
    }

    protected loadPaymentMethods(): void {
        const searchTerm = this.searchPaymentMethodControl.value.trim();
        const statusFilter =
            this.filterPaymentMethodForm.controls.status.value;
        const whereFilter: { isActive?: boolean } =
            statusFilter === StatusEnum.ACTIVE
                ? { isActive: true }
                : statusFilter === StatusEnum.INACTIVE
                  ? { isActive: false }
                  : {};

        this.isLoadingPaymentMethod.set(true);
        void this._ngxSpinnerService.show();

        this.loadPaymentMethods$(
            this.pageIndexPaymentMethod(),
            this.pageSizePaymentMethod(),
            whereFilter,
            searchTerm,
        )
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return of<PaymentMethodResponse>({
                        data: [],
                        total: 0,
                        page: this.pageIndexPaymentMethod(),
                        limit: this.pageSizePaymentMethod(),
                    });
                }),
                finalize(() => {
                    this.isLoadingPaymentMethod.set(false);
                    void this._ngxSpinnerService.hide();
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                const offset =
                    (this.pageIndexPaymentMethod() - 1) *
                    this.pageSizePaymentMethod();
                const rows: PaymentMethodRow[] = response.data.map(
                    (method, index) => ({
                        ...method,
                        recordNumber: offset + index + 1,
                        actions: [
                            {
                                label: 'Editar',
                                svgIcon: 'pencil',
                                class: TABLE_ACTION_CLASSES.edit,
                                action: () =>
                                    this.openEditPaymentMethodModal(method),
                            },
                            {
                                label: method.isActive
                                    ? 'Desactivar'
                                    : 'Activar',
                                svgIcon: 'power',
                                class: TABLE_ACTION_CLASSES.status,
                                action: () =>
                                    this.openChangeStatusPaymentMethodModal(
                                        method,
                                    ),
                            },
                            {
                                label: 'Eliminar',
                                svgIcon: 'trash-2',
                                class: TABLE_ACTION_CLASSES.delete,
                                action: () =>
                                    void this.removePaymentMethod(method),
                            },
                        ],
                    }),
                );

                this.dataSourcePaymentMethod.data = rows;
                this.totalRecordsPaymentMethod.set(response.total);
                this.activeCountPaymentMethod.set(
                    rows.filter((item) => item.isActive).length,
                );
                this.inactiveCountPaymentMethod.set(
                    rows.filter((item) => !item.isActive).length,
                );
            });
    }

    protected openCreatePaymentMethodModal(): void {
        const dialogRef = this._matDialog.open(CreatePaymentMethodComponent, {
            ...STANDARD_DIALOG_CONFIG,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Método de pago creado.');
                    this.pageIndexPaymentMethod.set(1);
                    this.loadPaymentMethods();
                }
            });
    }

    protected openEditPaymentMethodModal(method: PaymentMethod): void {
        const dialogRef = this._matDialog.open(EditPaymentMethodComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: method,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess(
                        'Método de pago actualizado.',
                    );
                    this.loadPaymentMethods();
                }
            });
    }

    protected openChangeStatusPaymentMethodModal(method: PaymentMethod): void {
        const dialogRef = this._matDialog.open(
            ChangeStatusPaymentMethodComponent,
            {
                ...STANDARD_DIALOG_CONFIG,
                data: method,
            },
        );
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updated) => {
                if (updated) {
                    void SwalAlertService.showSuccess(
                        'Estado del método de pago actualizado.',
                    );
                    this.loadPaymentMethods();
                }
            });
    }

    protected async removePaymentMethod(method: PaymentMethod): Promise<void> {
        const confirmed = await SwalAlertService.confirm(
            'Eliminar método de pago',
            `¿Deseas eliminar "${method.name}"?`,
            'Sí, eliminar',
        );
        if (!confirmed) {
            return;
        }
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.removePaymentMethod$(method.id).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            void SwalAlertService.showSuccess('Método de pago eliminado.');
            this.pageIndexPaymentMethod.set(1);
            this.loadPaymentMethods();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected onPageChangePaymentMethod(nextPage: number): void {
        this.pageIndexPaymentMethod.set(nextPage);
        this.loadPaymentMethods();
    }

    protected onPageSizeChangePaymentMethod(nextSize: number): void {
        this.pageSizePaymentMethod.set(nextSize);
        this.pageIndexPaymentMethod.set(1);
        this.loadPaymentMethods();
    }

    private setupSearchSubscriptionsPaymentMethod(): void {
        this.searchPaymentMethodControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexPaymentMethod.set(1);
                this.loadPaymentMethods();
            });

        this.filterPaymentMethodForm.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexPaymentMethod.set(1);
                this.loadPaymentMethods();
            });
    }

    private loadPaymentMethods$(
        page: number,
        limit: number,
        where: { isActive?: boolean },
        search: string,
    ): Observable<PaymentMethodResponse> {
        return this._paymentMethodsService.findAll(
            page,
            limit,
            where,
            search,
        );
    }

    private removePaymentMethod$(id: string): Observable<void> {
        return this._paymentMethodsService.remove(id);
    }
}
