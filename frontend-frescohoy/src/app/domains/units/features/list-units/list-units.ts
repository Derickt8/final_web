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
import type { Unit, UnitResponse, UnitRow } from '@/app/core/units/unit.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    StatCard,
} from '@/app/core/utils/index.type';
import { UnitsService } from '@/app/core/services/units.service';
import { StatusEnum } from '@/app/core/utils/status.type';
import {
    STANDARD_DIALOG_CONFIG,
    TABLE_ACTION_CLASSES,
    buildStatusCellRender,
    formatLocaleDate,
} from '@/app/core/utils/table-render.utils';
import { ChangeStatusUnitComponent } from '@/app/domains/units/features/change-status-unit/change-status-unit';
import { CreateUnitComponent } from '@/app/domains/units/features/create-unit/create-unit';
import { EditUnitComponent } from '@/app/domains/units/features/edit-unit/edit-unit';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-units',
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
    templateUrl: './list-units.html',
    styleUrl: './list-units.css',
})
export default class ListUnitsComponent implements OnInit {
    private readonly _unitsService = inject(UnitsService);
    private readonly _matDialog = inject(MatDialog);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);

    readonly createButtonConfig: ButtonCustomType = {
        title: 'Nueva Unidad',
        icon: 'plus',
        class: 'flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700',
    };

    protected readonly isLoadingUnit = signal(false);
    protected readonly pageIndexUnit = signal(1);
    protected readonly pageSizeUnit = signal(10);
    protected readonly totalRecordsUnit = signal(0);
    protected readonly activeCountUnit = signal(0);
    protected readonly inactiveCountUnit = signal(0);

    protected readonly searchUnitControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterUnitForm = new FormGroup({
        status: new FormControl<string>('', { nonNullable: true }),
    });

    protected readonly statusUnitOptions: CustomSelectOption[] = [
        { label: 'Activas', value: StatusEnum.ACTIVE },
        { label: 'Inactivas', value: StatusEnum.INACTIVE },
    ];

    protected readonly statCardsUnit = computed<StatCard[]>(() => [
        {
            title: 'Total Unidades',
            value: String(this.totalRecordsUnit()),
            subtext: 'Registros filtrados',
            svgIcon: 'scale',
            iconClass: 'text-emerald-600 dark:text-emerald-400',
            iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
        },
        {
            title: 'Activas en Página',
            value: String(this.activeCountUnit()),
            subtext: 'Disponibles en catálogo',
            svgIcon: 'circle-check',
            iconClass: 'text-sky-600 dark:text-sky-400',
            iconBgClass: 'bg-sky-50 dark:bg-sky-950/50',
        },
        {
            title: 'Inactivas en Página',
            value: String(this.inactiveCountUnit()),
            subtext: 'Suspendidas temporalmente',
            svgIcon: 'triangle-alert',
            iconClass: 'text-amber-600 dark:text-amber-400',
            iconBgClass: 'bg-amber-50 dark:bg-amber-950/50',
        },
    ]);

    protected readonly columnDefsUnit: ColumnDef<UnitRow>[] = [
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

    protected readonly dataSourceUnit = new MatTableDataSource<UnitRow>([]);

    ngOnInit(): void {
        this.setupSearchSubscriptionsUnit();
        this.loadInitialDataUnit();
    }

    protected loadInitialDataUnit(): void {
        this.loadUnits();
    }

    protected loadUnits(): void {
        const searchTerm = this.searchUnitControl.value.trim();
        const statusFilter = this.filterUnitForm.controls.status.value;
        const whereFilter: { isActive?: boolean } =
            statusFilter === StatusEnum.ACTIVE
                ? { isActive: true }
                : statusFilter === StatusEnum.INACTIVE
                  ? { isActive: false }
                  : {};

        this.isLoadingUnit.set(true);
        void this._ngxSpinnerService.show();

        this.loadUnits$(
            this.pageIndexUnit(),
            this.pageSizeUnit(),
            whereFilter,
            searchTerm,
        )
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return of<UnitResponse>({
                        data: [],
                        total: 0,
                        page: this.pageIndexUnit(),
                        limit: this.pageSizeUnit(),
                    });
                }),
                finalize(() => {
                    this.isLoadingUnit.set(false);
                    void this._ngxSpinnerService.hide();
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                const offset =
                    (this.pageIndexUnit() - 1) * this.pageSizeUnit();
                const rows: UnitRow[] = response.data.map((unit, index) => ({
                    ...unit,
                    recordNumber: offset + index + 1,
                    actions: [
                        {
                            label: 'Editar',
                            svgIcon: 'pencil',
                            class: TABLE_ACTION_CLASSES.edit,
                            action: () => this.openEditUnitModal(unit),
                        },
                        {
                            label: unit.isActive ? 'Desactivar' : 'Activar',
                            svgIcon: 'power',
                            class: TABLE_ACTION_CLASSES.status,
                            action: () =>
                                this.openChangeStatusUnitModal(unit),
                        },
                        {
                            label: 'Eliminar',
                            svgIcon: 'trash-2',
                            class: TABLE_ACTION_CLASSES.delete,
                            action: () => void this.removeUnit(unit),
                        },
                    ],
                }));

                this.dataSourceUnit.data = rows;
                this.totalRecordsUnit.set(response.total);
                this.activeCountUnit.set(
                    rows.filter((item) => item.isActive).length,
                );
                this.inactiveCountUnit.set(
                    rows.filter((item) => !item.isActive).length,
                );
            });
    }

    protected openCreateUnitModal(): void {
        const dialogRef = this._matDialog.open(CreateUnitComponent, {
            ...STANDARD_DIALOG_CONFIG,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Unidad creada.');
                    this.pageIndexUnit.set(1);
                    this.loadUnits();
                }
            });
    }

    protected openEditUnitModal(unit: Unit): void {
        const dialogRef = this._matDialog.open(EditUnitComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: unit,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((saved) => {
                if (saved) {
                    void SwalAlertService.showSuccess('Unidad actualizada.');
                    this.loadUnits();
                }
            });
    }

    protected openChangeStatusUnitModal(unit: Unit): void {
        const dialogRef = this._matDialog.open(ChangeStatusUnitComponent, {
            ...STANDARD_DIALOG_CONFIG,
            data: unit,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updated) => {
                if (updated) {
                    void SwalAlertService.showSuccess(
                        'Estado de unidad actualizado.',
                    );
                    this.loadUnits();
                }
            });
    }

    protected async removeUnit(unit: Unit): Promise<void> {
        const confirmed = await SwalAlertService.confirm(
            'Eliminar unidad',
            `¿Deseas eliminar "${unit.name}"?`,
            'Sí, eliminar',
        );
        if (!confirmed) {
            return;
        }
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.removeUnit$(unit.id).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            void SwalAlertService.showSuccess('Unidad eliminada.');
            this.pageIndexUnit.set(1);
            this.loadUnits();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected onPageChangeUnit(nextPage: number): void {
        this.pageIndexUnit.set(nextPage);
        this.loadUnits();
    }

    protected onPageSizeChangeUnit(nextSize: number): void {
        this.pageSizeUnit.set(nextSize);
        this.pageIndexUnit.set(1);
        this.loadUnits();
    }

    private setupSearchSubscriptionsUnit(): void {
        this.searchUnitControl.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexUnit.set(1);
                this.loadUnits();
            });

        this.filterUnitForm.valueChanges
            .pipe(
                debounceTime(350),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(() => {
                this.pageIndexUnit.set(1);
                this.loadUnits();
            });
    }

    private loadUnits$(
        page: number,
        limit: number,
        where: { isActive?: boolean },
        search: string,
    ): Observable<UnitResponse> {
        return this._unitsService.findAll(page, limit, where, search);
    }

    private removeUnit$(id: string): Observable<void> {
        return this._unitsService.remove(id);
    }
}
