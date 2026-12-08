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
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    EMPTY,
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    firstValueFrom,
    forkJoin,
    merge,
    switchMap,
    throwError,
    timeout,
} from 'rxjs';
import type {
    AuditResult,
    DashboardMonitorResponse,
    MonitorSummaryResponse,
} from '@/app/core/inventory/expiration-core-service/expiration-core.types';
import type {
    InventoryLot,
    InventoryLotRow,
    LotDerivedState,
} from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    GridCardItem,
    RowAction,
    StatCard,
} from '@/app/core/utils/index.type';
import type { ViewMode } from '@/custom-components/view-mode-toggle-custom/view-mode-toggle-custom';
import { SessionService } from '@/app/core/auth/session.service';
import {
    getMonitorSummaryIcon,
    getMonitorSummaryIconBgClass,
    getMonitorSummaryIconClass,
} from '@/app/core/icons/summary-icons';
import { ExpirationCoreService } from '@/app/core/inventory/expiration-core-service/expiration-core.service';
import { InventoryLotService } from '@/app/core/inventory/inventory-lot-service/inventory-lot.service';
import { formatBackendDate } from '@/app/core/utils/date-time.utils';
import { PublishOfferModalComponent } from '@/app/domains/commercial/publish-offers/publish-offer-modal/publish-offer-modal';
import { CreateInventoryLotComponent } from '@/app/domains/inventory/inventory-lots/create-inventory-lot/create-inventory-lot';
import { EditInventoryLotComponent } from '@/app/domains/inventory/inventory-lots/edit-inventory-lot/edit-inventory-lot';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { GridCustomComponent } from '@/custom-components/ui/grid-custom/grid-custom';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ViewModeToggleCustomComponent } from '@/custom-components/view-mode-toggle-custom/view-mode-toggle-custom';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';
import { EditPickupWindowComponent } from '../edit-pickup-window/edit-pickup-window';
import { ViewDetailInventoryLotComponent } from '../view-detail-inventory-lot/view-detail-inventory-lot';

@Component({
    selector: 'app-list-expiration-monitor',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        MatButtonModule,
        MatIconModule,
        ButtonCreateCustomComponent,
        CardCustomComponent,
        SearchCustomComponent,
        CustomSelectComponent,
        ViewModeToggleCustomComponent,
        TableCustomComponent,
        GridCustomComponent,
        PaginatorComponent,
    ],
    templateUrl: './list-expiration-monitor.html',
})
export default class ListExpirationMonitorComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _matDialog = inject(MatDialog);
    private readonly _router = inject(Router);
    private readonly _spinner = inject(NgxSpinnerService);
    private readonly _sessionService = inject(SessionService);
    private readonly _expirationCoreService = inject(ExpirationCoreService);
    private readonly _inventoryLotService = inject(InventoryLotService);

    protected readonly createInventoryLotButtonConfig: ButtonCustomType = {
        title: 'Ingresar Nuevo Lote',
        icon: 'plus',
        class: 'rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700',
    };
    protected readonly isLoadingMonitor = signal(false);
    protected readonly isRunningAuditMonitor = signal(false);
    protected readonly viewModeMonitor = signal<ViewMode>('list');
    protected readonly pageIndexMonitor = signal(1);
    protected readonly pageSizeMonitor = signal(10);
    protected readonly totalRecordsMonitor = signal(0);
    protected readonly monitorLots = signal<InventoryLot[]>([]);
    protected readonly summaryMonitorList = signal<MonitorSummaryResponse[]>([]);

    protected readonly searchMonitorControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterMonitorForm = new FormGroup({
        lotState: new FormControl<LotDerivedState | ''>('', {
            nonNullable: true,
        }),
    });

    protected readonly lotStateOptionsMonitor: CustomSelectOption[] = [
        { value: 'ACTIVE', label: 'Disponible' },
        { value: 'EXPIRING_SOON', label: 'Próximo a vencer (1-5d)' },
        { value: 'LIQUIDATION', label: 'En Oferta FrescoHoy' },
        { value: 'DEPLETED', label: 'Agotado (Stock 0)' },
        { value: 'BLOCKED', label: 'Vencido / Bloqueado' },
    ];

    protected readonly statCardsMonitor = computed<StatCard[]>(() => {
        const summary = this.summaryMonitorList();
        if (!summary.length) {
            return [];
        }
        return summary.map((item) => {
            const title = item.title?.trim() || 'RESUMEN';
            return {
                title,
                value: String(item.count ?? 0),
                subtext: item.description || '',
                svgIcon: getMonitorSummaryIcon(title),
                iconClass: getMonitorSummaryIconClass(title),
                iconBgClass: getMonitorSummaryIconBgClass(title),
            };
        });
    });

    protected readonly displayedColumnsMonitor: string[] = [
        'recordNumber',
        'lotCode',
        'product',
        'currentStock',
        'expirationDate',
        'dailyVelocity',
        'liquidationOffer',
        'actions',
    ];

    protected readonly columnDefsMonitor: ColumnDef<InventoryLotRow>[] = [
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
            field: 'lotCode',
            header: 'Lote / Proveedor',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.lotCode,
                class: 'font-bold text-gray-900 dark:text-gray-100',
                secondaryText: row.supplierName,
                svgIcon: 'boxes',
                iconClass: 'h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400',
            }),
        },
        {
            field: 'product',
            header: 'Producto',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => ({
                text: row.product?.name ?? '-',
                class: 'font-semibold text-gray-900 dark:text-gray-100',
                secondaryText: row.product
                    ? `${row.product.code} · ${row.product.categoryName}`
                    : '',
            }),
        },
        {
            field: 'currentStock',
            header: 'Stock / Base',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: `${row.currentStock ?? 0} / ${row.initialQuantity} uds`,
                class:
                    (row.currentStock ?? 0) === 0
                        ? 'font-bold text-gray-400'
                        : 'font-bold text-gray-900 dark:text-gray-100',
                secondaryText: `$${Number(row.basePrice).toFixed(2)}`,
            }),
        },
        {
            field: 'expirationDate',
            header: 'Caducidad',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => {
                if (!row.expirationDate) {
                    return {
                        text: 'No perecedero',
                        ngClass:
                            'rounded-full px-3 py-1 text-xs font-bold bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
                        secondaryText: 'Sin caducidad',
                    };
                }
                const days = row.daysRemaining ?? 0;
                return {
                    text: days <= 0 ? 'Vencido' : `${days} días`,
                    ngClass: this.getSemaphoreBadgeClass(row.urgencySemaphore),
                    secondaryText: formatBackendDate(row.expirationDate) ?? '',
                };
            },
        },
        {
            field: 'dailyVelocity',
            header: 'Rotación / Riesgo',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: `${row.dailyVelocity ?? '0.00'} uds/día`,
                class: 'text-xs font-bold text-gray-700 dark:text-gray-200',
                secondaryText: `Proy: ${row.projectedSales ?? '0.00'} · Riesgo: ${row.estimatedUnitsAtRisk ?? 0}`,
            }),
        },
        {
            field: 'liquidationOffer',
            header: 'Estado del Lote',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => {
                if (row.isBlocked) {
                    return {
                        text: 'Bloqueado',
                        ngClass:
                            'rounded-full px-3 py-1 text-xs font-bold bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
                    };
                }
                if (
                    row.expirationDate &&
                    (row.daysRemaining ?? 1) <= 0 &&
                    (row.currentStock ?? 0) > 0
                ) {
                    return {
                        text: 'Vencido · Por bloquear',
                        ngClass:
                            'rounded-full px-3 py-1 text-xs font-bold bg-red-600 text-white',
                    };
                }
                if (row.liquidationOffer?.isActive) {
                    return {
                        text: `En Oferta -${row.liquidationOffer.discountPercentage}% · $${Number(row.liquidationOffer.offerPrice).toFixed(2)}`,
                        ngClass:
                            'rounded-full px-3 py-1 text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
                        secondaryText: `${row.liquidationOffer.unitsAtRisk} uds publicadas`,
                    };
                }
                if ((row.currentStock ?? 0) === 0) {
                    return {
                        text: 'Agotado',
                        ngClass:
                            'rounded-full px-3 py-1 text-xs font-bold bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400',
                    };
                }
                if (row.derivedState === 'EXPIRING_SOON') {
                    return {
                        text: 'Próximo a vencer',
                        ngClass:
                            'rounded-full px-3 py-1 text-xs font-bold bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300',
                    };
                }
                return {
                    text: 'Disponible',
                    ngClass:
                        'rounded-full px-3 py-1 text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
                };
            },
        },
    ];

    protected readonly monitorDataSource = computed(() => {
        const offset = (this.pageIndexMonitor() - 1) * this.pageSizeMonitor();
        const rows: InventoryLotRow[] = this.monitorLots().map((lot, index) => ({
            ...lot,
            recordNumber: offset + index + 1,
            actions: this.buildMonitorRowActions(lot),
        }));
        return new MatTableDataSource<InventoryLotRow>(rows);
    });

    protected readonly gridCardsMonitor = computed<GridCardItem<InventoryLot>[]>(
        () =>
            this.monitorLots().map((lot) => ({
                id: lot.id ?? lot.lotCode,
                raw: lot,
                code: lot.lotCode,
                title: lot.product?.name ?? lot.lotCode,
                meta: lot.expirationDate
                    ? `${lot.supplierName} · Vence ${formatBackendDate(lot.expirationDate) ?? ''}`
                    : `${lot.supplierName} · No perecedero`,
                description: `Stock: ${lot.currentStock ?? 0}/${lot.initialQuantity} uds · Rotación: ${lot.dailyVelocity ?? '0.00'} uds/día · Riesgo: ${lot.estimatedUnitsAtRisk ?? 0}`,
                fallbackIcon: 'boxes',
                status: {
                    text: lot.liquidationOffer?.isActive
                        ? `-${lot.liquidationOffer.discountPercentage}% · $${Number(lot.liquidationOffer.offerPrice).toFixed(2)}`
                        : lot.derivedState ?? 'ACTIVE',
                    class: this.getSemaphoreBadgeClass(lot.urgencySemaphore),
                },
                footer: {
                    label: 'Caducidad',
                    value: lot.expirationDate
                        ? `${lot.daysRemaining ?? 0} días`
                        : 'Sin vencimiento',
                },
                actions: this.buildMonitorRowActions(lot),
            })),
    );

    ngOnInit(): void {
        this.loadInitialMonitorData();
        this.loadMonitorSearchValues();
    }

    protected openCreateLotModal(): void {
        const dialogRef = this._matDialog.open(CreateInventoryLotComponent, {
            width: '750px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((createdLot) => {
                if (createdLot) {
                    this.reloadMonitor();
                }
            });
    }

    protected async runAuditNowMonitor(): Promise<void> {
        if (!this._sessionService.companyId || this.isRunningAuditMonitor()) {
            return;
        }
        this.isRunningAuditMonitor.set(true);
        this._spinner.show();
        try {
            const result = await firstValueFrom(
                this.auditExpiringStock$().pipe(
                    timeout(15000),
                    catchError((error: HttpErrorResponse) => {
                        void SwalAlertService.showError(
                            ErrorUtils.getErrorMessage(error),
                        );
                        return throwError(() => error);
                    }),
                    finalize(() => {
                        this._spinner.hide();
                    }),
                ),
            );
            await SwalAlertService.showSuccess(
                `Lotes vencidos bloqueados: ${result.expiredLotsBlocked} (${result.totalWasteUnits} uds) · Ofertas publicadas o actualizadas: ${result.offersActivatedOrUpdated} (${result.totalUnitsAtRisk} uds en oferta).`,
                'Revisión de Vencimientos Completada',
            );
            this.reloadMonitor();
        } finally {
            this.isRunningAuditMonitor.set(false);
        }
    }

    protected handleMonitorPageChange(page: number): void {
        this.pageIndexMonitor.set(page);
        this.fetchMonitorPage();
    }

    protected handleMonitorPageSizeChange(limit: number): void {
        this.pageSizeMonitor.set(limit);
        this.pageIndexMonitor.set(1);
        this.fetchMonitorPage();
    }

    protected handleMonitorViewModeChange(mode: ViewMode): void {
        this.viewModeMonitor.set(mode);
    }

    protected reloadMonitor(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearExpirationMonitor();
            return;
        }
        this.pageIndexMonitor.set(1);
        this.isLoadingMonitor.set(true);
        forkJoin({
            monitor: this.loadMonitor$(),
            summary: this.loadSummary$(),
        })
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingMonitor.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(({ monitor, summary }) => {
                this.summaryMonitorList.set(summary);
                this.applyMonitorResponse(monitor);
            });
    }

    protected clearMonitorFilters(): void {
        this.searchMonitorControl.setValue('');
        this.filterMonitorForm.controls.lotState.setValue('');
    }

    private loadInitialMonitorData(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearExpirationMonitor();
            return;
        }
        this.isLoadingMonitor.set(true);
        this.pageIndexMonitor.set(1);
        forkJoin({
            monitor: this.loadMonitor$(),
            summary: this.loadSummary$(),
        })
            .pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingMonitor.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe(({ monitor, summary }) => {
                this.summaryMonitorList.set(summary);
                this.applyMonitorResponse(monitor);
            });
    }

    private loadMonitorSearchValues(): void {
        merge(
            this.searchMonitorControl.valueChanges.pipe(
                debounceTime(350),
                distinctUntilChanged(),
            ),
            this.filterMonitorForm.valueChanges.pipe(debounceTime(150)),
        )
            .pipe(
                switchMap(() => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.clearExpirationMonitor();
                        return EMPTY;
                    }
                    this.isLoadingMonitor.set(true);
                    this.pageIndexMonitor.set(1);
                    return this.loadMonitor$().pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingMonitor.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.applyMonitorResponse(response);
                },
            });
    }

    private fetchMonitorPage(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearExpirationMonitor();
            return;
        }
        this.isLoadingMonitor.set(true);
        this.loadMonitor$()
            .pipe(
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingMonitor.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (response) => {
                    this.applyMonitorResponse(response);
                },
            });
    }

    private applyMonitorResponse(response: DashboardMonitorResponse): void {
        this.monitorLots.set(response.data);
        this.totalRecordsMonitor.set(response.total);
    }

    private clearExpirationMonitor(): void {
        this.monitorLots.set([]);
        this.summaryMonitorList.set([]);
        this.totalRecordsMonitor.set(0);
    }

    private buildMonitorRowActions(lot: InventoryLot): RowAction[] {
        const actions: RowAction[] = [
            {
                label: 'Ver detalle del lote',
                svgIcon: 'eye',
                class: 'text-emerald-600 dark:text-emerald-400',
                action: () => {
                    this.openLotDetailModal(lot);
                },
            },
        ];

        if (!lot.isBlocked) {
            actions.push({
                label: 'Editar lote',
                svgIcon: 'pencil',
                class: 'text-indigo-600 dark:text-indigo-400',
                action: () => {
                    this.openEditLotModal(lot);
                },
            });
        }

        if (
            !lot.isBlocked &&
            lot.expirationDate &&
            (lot.daysRemaining ?? 1) <= 0
        ) {
            actions.push({
                label: 'Bloquear lote vencido',
                svgIcon: 'ban',
                class: 'text-red-600 dark:text-red-400',
                action: () => {
                    void this.confirmBlockExpiredLot(lot);
                },
            });
        }

        if (lot.liquidationOffer?.isActive) {
            actions.push({
                label: 'Editar horario de retiro',
                svgIcon: 'clock',
                class: 'text-amber-600 dark:text-amber-400',
                action: () => {
                    this.openEditPickupWindowModal(lot);
                },
            });
        }

        if (
            !lot.isBlocked &&
            (lot.currentStock ?? 0) > 0 &&
            (!lot.expirationDate || (lot.daysRemaining ?? 1) > 0) &&
            !lot.liquidationOffer?.isActive
        ) {
            actions.push({
                label: 'Publicar en Oferta',
                svgIcon: 'tag',
                class: 'text-emerald-600 dark:text-emerald-400',
                action: () => {
                    this.openPublishOfferModal(lot);
                },
            });
        }

        if (
            !lot.isBlocked &&
            (lot.currentStock ?? 0) > 0 &&
            (!lot.expirationDate || (lot.daysRemaining ?? 1) > 0)
        ) {
            actions.push({
                label: 'Registrar salida',
                svgIcon: 'arrow-right-left',
                class: 'text-blue-600 dark:text-blue-400',
                action: () => {
                    void this._router.navigate(['/inventory/dispatch'], {
                        queryParams: { idProduct: lot.idProduct },
                    });
                },
            });
        }

        return actions;
    }

    private openLotDetailModal(lot: InventoryLot): void {
        this._matDialog.open(ViewDetailInventoryLotComponent, {
            width: '750px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: lot,
        });
    }

    private openEditLotModal(lot: InventoryLot): void {
        const dialogRef = this._matDialog.open(EditInventoryLotComponent, {
            width: '650px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: lot,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updatedLot) => {
                if (updatedLot) {
                    this.reloadMonitor();
                }
            });
    }

    private async confirmBlockExpiredLot(lot: InventoryLot): Promise<void> {
        if (!lot.id) {
            return;
        }
        const confirmed = await SwalAlertService.confirm(
            'Bloquear Lote Vencido',
            `¿Confirmas bloquear el lote "${lot.lotCode}" (${lot.currentStock ?? 0} uds restantes) por vencimiento? Se registrará la baja en el Kardex.`,
            'Sí, bloquear lote',
            'Cancelar',
            'warning',
        );
        if (!confirmed) {
            return;
        }
        this._spinner.show();
        await firstValueFrom(
            this.blockExpiredLot$(lot.id).pipe(
                timeout(15000),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return throwError(() => error);
                }),
                finalize(() => {
                    this._spinner.hide();
                }),
            ),
        );
        await SwalAlertService.showSuccess(
            `Lote ${lot.lotCode} bloqueado y dado de baja en el Kardex.`,
        );
        this.reloadMonitor();
    }

    private openEditPickupWindowModal(lot: InventoryLot): void {
        const dialogRef = this._matDialog.open(EditPickupWindowComponent, {
            width: '650px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: lot,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updatedOffer) => {
                if (updatedOffer) {
                    this.fetchMonitorPage();
                }
            });
    }

    private openPublishOfferModal(lot: InventoryLot): void {
        const dialogRef = this._matDialog.open(PublishOfferModalComponent, {
            width: '720px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: lot,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((publishedOffer) => {
                if (publishedOffer) {
                    this.reloadMonitor();
                }
            });
    }

    private getSemaphoreBadgeClass(urgency?: string): string {
        const base = 'rounded-full px-3 py-1 text-xs font-bold';
        switch (urgency) {
            case 'EXPIRED':
                return `${base} bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300`;
            case 'RED':
                return `${base} bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300`;
            case 'YELLOW':
                return `${base} bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300`;
            default:
                return `${base} bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300`;
        }
    }

    private loadMonitor$(): Observable<DashboardMonitorResponse> {
        return this._expirationCoreService.getDashboardMonitor(
            this.pageIndexMonitor(),
            this.pageSizeMonitor(),
            {},
            this.searchMonitorControl.value,
            this.filterMonitorForm.controls.lotState.value,
            'expirationDate',
            'asc',
        );
    }

    private loadSummary$(): Observable<MonitorSummaryResponse[]> {
        return this._expirationCoreService.getSummary();
    }

    private auditExpiringStock$(): Observable<AuditResult> {
        return this._expirationCoreService.auditExpiringStock();
    }

    private blockExpiredLot$(idLot: string): Observable<InventoryLot> {
        return this._inventoryLotService.blockExpiredLot(idLot);
    }
}
