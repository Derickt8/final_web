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
    Unit,
    UnitResponse,
    UnitRow,
    UnitSummaryResponse,
} from '@/app/core/administration/unit-service/unit.types';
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
    getUnitSummaryIcon,
    getUnitSummaryIconBgClass,
    getUnitSummaryIconClass,
} from '@/app/core/icons/summary-icons';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';
import { ChangeStatusUnitComponent } from '../change-status-unit/change-status-unit';
import { CreateEditUnitComponent } from '../create-edit-unit/create-edit-unit';

@Component({
    selector: 'app-list-units',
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
    templateUrl: './list-units.html',
})
export default class ListUnitsComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _matDialog = inject(MatDialog);
    private readonly _sessionService = inject(SessionService);
    private readonly _unitService = inject(UnitService);

    protected readonly createUnitButtonConfig: ButtonCustomType = {
        title: 'Nueva Presentación',
        icon: 'plus',
        class: 'rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700',
    };
    protected readonly isLoadingUnits = signal(false);
    protected readonly pageIndexUnits = signal(1);
    protected readonly pageSizeUnits = signal(10);
    protected readonly totalRecordsUnits = signal(0);
    protected readonly unitsList = signal<Unit[]>([]);
    protected readonly summaryUnitsList = signal<UnitSummaryResponse[]>([]);

    protected readonly searchUnitsControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterUnitsForm = new FormGroup({
        isActive: new FormControl<CustomSelectValue>('', {
            nonNullable: true,
        }),
    });

    protected readonly statusOptionsUnits: CustomSelectOption[] = [
        { value: true, label: 'Activas' },
        { value: false, label: 'Inactivas' },
    ];

    protected readonly statCardsUnits = computed<StatCard[]>(() => {
        const summary = this.summaryUnitsList();
        if (!summary.length) {
            return [];
        }
        return summary.map((item) => {
            const title = item.title?.trim() || 'RESUMEN';
            return {
                title,
                value: String(item.count ?? 0),
                subtext: item.description ?? '',
                svgIcon: getUnitSummaryIcon(title),
                iconClass: getUnitSummaryIconClass(title),
                iconBgClass: getUnitSummaryIconBgClass(title),
            };
        });
    });

    protected readonly displayedColumnsUnits: string[] = [
        'recordNumber',
        'code',
        'name',
        'symbol',
        'allowsDecimals',
        'isActive',
        'actions',
    ];

    protected readonly columnDefsUnits: ColumnDef<UnitRow>[] = [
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
            field: 'name',
            header: 'Presentación / Unidad',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.name,
                class: 'font-bold text-gray-900 dark:text-gray-100',
            }),
        },
        {
            field: 'symbol',
            header: 'Símbolo',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: row.symbol,
                ngClass:
                    'rounded-lg bg-gray-100 px-2.5 py-1 font-mono text-xs font-bold text-gray-700 dark:bg-zinc-800 dark:text-gray-300',
            }),
        },
        {
            field: 'allowsDecimals',
            header: 'Precisión',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: row.allowsDecimals ? 'Con decimales' : 'Entero exacto',
                ngClass:
                    'rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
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

    protected readonly unitsDataSource = computed(() => {
        const offset = (this.pageIndexUnits() - 1) * this.pageSizeUnits();
        const rows: UnitRow[] = this.unitsList().map((unit, index) => ({
            ...unit,
            recordNumber: offset + index + 1,
            actions: [
                {
                    label: 'Editar presentación',
                    svgIcon: 'pencil',
                    class: 'text-blue-600 dark:text-blue-400',
                    action: () => {
                        this.openCreateEditUnitModal(unit);
                    },
                },
                {
                    label: unit.isActive
                        ? 'Desactivar presentación'
                        : 'Activar presentación',
                    svgIcon: 'power',
                    class: unit.isActive
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-600 dark:text-emerald-400',
                    action: () => {
                        this.openChangeStatusUnitModal(unit);
                    },
                },
            ],
        }));
        return new MatTableDataSource<UnitRow>(rows);
    });

    ngOnInit(): void {
        this.loadInitialUnits();
        this.loadUnitSearchValues();
    }

    protected openCreateEditUnitModal(unit?: Unit): void {
        const dialogRef = this._matDialog.open(CreateEditUnitComponent, {
            width: '700px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: unit ?? null,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((savedUnit) => {
                if (savedUnit) {
                    this.reloadUnits();
                }
            });
    }

    protected openChangeStatusUnitModal(unit: Unit): void {
        const dialogRef = this._matDialog.open(ChangeStatusUnitComponent, {
            width: '520px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: unit,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updatedUnit) => {
                if (updatedUnit) {
                    this.reloadUnits();
                }
            });
    }

    protected handleUnitsPageChange(page: number): void {
        this.pageIndexUnits.set(page);
        this.reloadUnits();
    }

    protected handleUnitsPageSizeChange(limit: number): void {
        this.pageSizeUnits.set(limit);
        this.pageIndexUnits.set(1);
        this.reloadUnits();
    }

    protected clearUnitsFilters(): void {
        this.searchUnitsControl.setValue('');
        this.filterUnitsForm.controls.isActive.setValue('');
    }

    private loadInitialUnits(): void {
        if (!this._sessionService.isAdmin) {
            this.clearUnitsState();
            return;
        }
        this.pageIndexUnits.set(1);
        this.reloadUnits();
    }

    private loadUnitSearchValues(): void {
        merge(
            this.searchUnitsControl.valueChanges.pipe(
                debounceTime(350),
                distinctUntilChanged(),
            ),
            this.filterUnitsForm.valueChanges.pipe(debounceTime(150)),
        )
            .pipe(
                switchMap(() => {
                    if (!this._sessionService.isAdmin) {
                        this.clearUnitsState();
                        return EMPTY;
                    }
                    this.isLoadingUnits.set(true);
                    this.pageIndexUnits.set(1);
                    return this.loadUnits$().pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingUnits.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.unitsList.set(response.data);
                    this.totalRecordsUnits.set(response.total);
                },
            });
    }

    private reloadUnits(): void {
        if (!this._sessionService.isAdmin) {
            this.clearUnitsState();
            return;
        }
        this.isLoadingUnits.set(true);
        forkJoin({
            units: this.loadUnits$(),
            summary: this.loadUnitSummary$(),
        })
            .pipe(
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingUnits.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: ({ units, summary }) => {
                    this.unitsList.set(units.data);
                    this.totalRecordsUnits.set(units.total);
                    this.summaryUnitsList.set(summary);
                },
            });
    }

    private clearUnitsState(): void {
        this.unitsList.set([]);
        this.totalRecordsUnits.set(0);
        this.summaryUnitsList.set([]);
    }

    private loadUnits$(): Observable<UnitResponse> {
        const isActiveFilter = this.filterUnitsForm.controls.isActive.value;
        const where: Record<string, unknown> = {};
        if (typeof isActiveFilter === 'boolean') {
            where['isActive'] = isActiveFilter;
        }
        return this._unitService.findAll(
            this.pageIndexUnits(),
            this.pageSizeUnits(),
            where,
            this.searchUnitsControl.value,
            'createdAt',
            'desc',
        );
    }

    private loadUnitSummary$(): Observable<UnitSummaryResponse[]> {
        return this._unitService.getSummary();
    }
}
