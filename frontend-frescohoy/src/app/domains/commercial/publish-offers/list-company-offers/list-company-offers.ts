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
    LiquidationOfferRow,
    MarketplaceOfferResponse,
    MonitorSummaryResponse,
} from '@/app/core/inventory/expiration-core-service/expiration-core.types';
import type {
    InventoryLot,
    LiquidationOffer,
} from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';
import type {
    ColumnDef,
    CustomSelectOption,
    RowAction,
    StatCard,
} from '@/app/core/utils/index.type';
import { SessionService } from '@/app/core/auth/session.service';
import {
    getCompanyOfferSummaryIcon,
    getCompanyOfferSummaryIconBgClass,
    getCompanyOfferSummaryIconClass,
} from '@/app/core/icons/summary-icons';
import { ExpirationCoreService } from '@/app/core/inventory/expiration-core-service/expiration-core.service';
import { formatBackendDate, formatBackendDateTime } from '@/app/core/utils/date-time.utils';
import { EditPickupWindowComponent } from '@/app/domains/inventory/expiration-monitor/edit-pickup-window/edit-pickup-window';
import { ButtonCreateCustomComponent } from '@/custom-components/button-create-custom/button-create-custom.component';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { CardCustomComponent } from '@/custom-components/ui/card-custom/card-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';
import { TableCustomComponent } from '@/custom-components/ui/table-custom/table-custom.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';
import { ChangeStatusOfferComponent } from '../change-status-offer/change-status-offer';
import { PublishOfferModalComponent } from '../publish-offer-modal/publish-offer-modal';

@Component({
    selector: 'app-list-company-offers',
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
    templateUrl: './list-company-offers.html',
})
export default class ListCompanyOffersComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _matDialog = inject(MatDialog);
    private readonly _sessionService = inject(SessionService);
    private readonly _expirationCoreService = inject(ExpirationCoreService);

    protected readonly publishOfferButtonConfig: ButtonCustomType = {
        title: 'Publicar Lote en Oferta',
        icon: 'tag',
        class: 'rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700',
    };
    protected readonly isLoadingOffers = signal(false);
    protected readonly pageIndexOffers = signal(1);
    protected readonly pageSizeOffers = signal(10);
    protected readonly totalRecordsOffers = signal(0);
    protected readonly companyOffers = signal<LiquidationOffer[]>([]);
    protected readonly summaryOffersList = signal<MonitorSummaryResponse[]>([]);

    protected readonly searchOffersControl = new FormControl<string>('', {
        nonNullable: true,
    });
    protected readonly filterOffersForm = new FormGroup({
        isActive: new FormControl<string>('', { nonNullable: true }),
    });

    protected readonly statusFilterOptionsOffers: CustomSelectOption[] = [
        { value: 'true', label: 'Activas en Tienda' },
        { value: 'false', label: 'Pausadas' },
    ];

    protected readonly statCardsOffers = computed<StatCard[]>(() => {
        const summary = this.summaryOffersList();
        if (!summary.length) {
            return [];
        }
        return summary.map((item) => {
            const title = item.title?.trim() || 'RESUMEN';
            return {
                title,
                value: String(item.count ?? 0),
                subtext: item.description || '',
                svgIcon: getCompanyOfferSummaryIcon(title),
                iconClass: getCompanyOfferSummaryIconClass(title),
                iconBgClass: getCompanyOfferSummaryIconBgClass(title),
            };
        });
    });

    protected readonly displayedColumnsOffers: string[] = [
        'recordNumber',
        'lot',
        'discountPercentage',
        'unitsAtRisk',
        'pickupStartTime',
        'isActive',
        'actions',
    ];

    protected readonly columnDefsOffers: ColumnDef<LiquidationOfferRow>[] = [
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
            field: 'lot',
            header: 'Producto y Lote',
            headerClass: 'text-left',
            cellClass: 'text-left',
            cellRenderer: (row) => {
                const expiration = row.lot?.expirationDate
                    ? `Vence ${formatBackendDate(row.lot.expirationDate) ?? ''}`
                    : 'No perecedero';
                return {
                    text: row.lot?.product?.name ?? '-',
                    class: 'font-bold text-gray-900 dark:text-gray-100',
                    secondaryText: `${row.lot?.lotCode ?? ''} · ${expiration}`,
                    svgIcon: 'tag',
                    iconClass: 'h-6 w-6 shrink-0 text-amber-600 dark:text-amber-400',
                };
            },
        },
        {
            field: 'discountPercentage',
            header: 'Descuento y Precio',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: `-${row.discountPercentage}% · $${Number(row.offerPrice).toFixed(2)}`,
                ngClass:
                    'rounded-full px-3 py-1 text-xs font-extrabold bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
                secondaryText: `Normal $${Number(row.lot?.basePrice ?? 0).toFixed(2)}`,
            }),
        },
        {
            field: 'unitsAtRisk',
            header: 'Unidades en Oferta',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: `${row.unitsAtRisk} uds`,
                class: 'font-bold text-gray-900 dark:text-gray-100',
                secondaryText: `Stock lote: ${row.lot?.currentStock ?? 0} uds`,
            }),
        },
        {
            field: 'pickupStartTime',
            header: 'Horario de Retiro',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) => ({
                text: formatBackendDateTime(row.pickupStartTime) ?? '-',
                class: 'text-xs font-bold text-gray-800 dark:text-gray-200',
                secondaryText: `Hasta ${formatBackendDateTime(row.pickupEndTime) ?? '-'}`,
            }),
        },
        {
            field: 'isActive',
            header: 'Visibilidad',
            headerClass: 'text-center',
            cellClass: 'text-center',
            cellRenderer: (row) =>
                row.isActive
                    ? {
                          text: 'Publicada (Cliente)',
                          ngClass:
                              'rounded-full px-3 py-1 text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
                      }
                    : {
                          text: 'Pausada',
                          ngClass:
                              'rounded-full px-3 py-1 text-xs font-bold bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-300',
                      },
        },
        {
            field: 'actions',
            header: 'Acciones',
            headerClass: 'text-center',
            cellClass: 'text-center',
        },
    ];

    protected readonly offersDataSource = computed<
        MatTableDataSource<LiquidationOfferRow>
    >(() => {
        const offset = (this.pageIndexOffers() - 1) * this.pageSizeOffers();
        const rows: LiquidationOfferRow[] = this.companyOffers().map(
            (offer, index) => ({
                ...offer,
                recordNumber: offset + index + 1,
                actions: this.buildOfferRowActions(offer),
            }),
        );
        return new MatTableDataSource(rows);
    });

    ngOnInit(): void {
        this.loadInitialOffersData();
        this.loadOffersSearchValues();
    }

    protected openPublishOfferModal(lot: InventoryLot | null = null): void {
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
            .subscribe((savedOffer) => {
                if (savedOffer) {
                    this.reloadCompanyOffers();
                }
            });
    }

    protected handleOffersPageChange(page: number): void {
        this.pageIndexOffers.set(page);
        this.fetchOffersPage();
    }

    protected handleOffersPageSizeChange(limit: number): void {
        this.pageSizeOffers.set(limit);
        this.pageIndexOffers.set(1);
        this.fetchOffersPage();
    }

    protected clearOffersFilters(): void {
        this.searchOffersControl.setValue('', { emitEvent: false });
        this.filterOffersForm.controls.isActive.setValue('', {
            emitEvent: false,
        });
        this.reloadCompanyOffers();
    }

    protected reloadCompanyOffers(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearCompanyOffers();
            return;
        }
        this.pageIndexOffers.set(1);
        this.isLoadingOffers.set(true);
        forkJoin({
            offers: this.loadCompanyOffers$(),
            summary: this.loadCompanyOffersSummary$(),
        })
            .pipe(
                takeUntilDestroyed(this._destroyRef),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingOffers.set(false);
                }),
            )
            .subscribe(({ offers, summary }) => {
                this.companyOffers.set(offers.data);
                this.totalRecordsOffers.set(offers.total);
                this.summaryOffersList.set(summary);
            });
    }

    private loadInitialOffersData(): void {
        this.reloadCompanyOffers();
    }

    private loadOffersSearchValues(): void {
        merge(
            this.searchOffersControl.valueChanges.pipe(
                debounceTime(350),
                distinctUntilChanged(),
            ),
            this.filterOffersForm.valueChanges.pipe(
                debounceTime(150),
                distinctUntilChanged(),
            ),
        )
            .pipe(
                switchMap(() => {
                    const companyId = this._sessionService.companyId;
                    if (!companyId) {
                        this.clearCompanyOffers();
                        return EMPTY;
                    }
                    this.pageIndexOffers.set(1);
                    this.isLoadingOffers.set(true);
                    return this.loadCompanyOffers$().pipe(
                        catchError((error: HttpErrorResponse) => {
                            void SwalAlertService.showError(
                                ErrorUtils.getErrorMessage(error),
                            );
                            return EMPTY;
                        }),
                        finalize(() => {
                            this.isLoadingOffers.set(false);
                        }),
                    );
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((response) => {
                this.companyOffers.set(response.data);
                this.totalRecordsOffers.set(response.total);
            });
    }

    private fetchOffersPage(): void {
        const companyId = this._sessionService.companyId;
        if (!companyId) {
            this.clearCompanyOffers();
            return;
        }
        this.isLoadingOffers.set(true);
        this.loadCompanyOffers$()
            .pipe(
                takeUntilDestroyed(this._destroyRef),
                catchError((error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                    return EMPTY;
                }),
                finalize(() => {
                    this.isLoadingOffers.set(false);
                }),
            )
            .subscribe((response) => {
                this.companyOffers.set(response.data);
                this.totalRecordsOffers.set(response.total);
            });
    }

    private clearCompanyOffers(): void {
        this.companyOffers.set([]);
        this.totalRecordsOffers.set(0);
        this.summaryOffersList.set([]);
    }

    private buildOfferLotPayload(offer: LiquidationOffer): InventoryLot {
        return {
            id: offer.idLot,
            idCompany: offer.idCompany,
            idProduct: offer.lot?.idProduct ?? '',
            product: offer.lot?.product ?? null,
            supplierName: offer.lot?.supplierName ?? '',
            lotCode: offer.lot?.lotCode ?? '',
            initialQuantity: offer.lot?.initialQuantity ?? offer.unitsAtRisk,
            currentStock: offer.lot?.currentStock ?? offer.unitsAtRisk,
            unitCost: offer.lot?.unitCost ?? 0,
            basePrice: offer.lot?.basePrice ?? offer.offerPrice,
            entryDate: offer.lot?.entryDate ?? '',
            expirationDate: offer.lot?.expirationDate ?? null,
            liquidationOffer: offer,
        };
    }

    private openEditPickupWindowModal(offer: LiquidationOffer): void {
        const dialogRef = this._matDialog.open(EditPickupWindowComponent, {
            width: '650px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: this.buildOfferLotPayload(offer),
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updatedOffer) => {
                if (updatedOffer) {
                    this.reloadCompanyOffers();
                }
            });
    }

    private openChangeStatusOfferModal(offer: LiquidationOffer): void {
        const dialogRef = this._matDialog.open(ChangeStatusOfferComponent, {
            width: '540px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            restoreFocus: true,
            data: offer,
        });
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((updatedOffer) => {
                if (updatedOffer) {
                    this.reloadCompanyOffers();
                }
            });
    }

    private buildOfferRowActions(offer: LiquidationOffer): RowAction[] {
        return [
            {
                label: 'Editar oferta',
                svgIcon: 'pencil',
                class: 'text-blue-600 dark:text-blue-400',
                action: () => {
                    this.openPublishOfferModal(this.buildOfferLotPayload(offer));
                },
            },
            {
                label: 'Horario de retiro',
                svgIcon: 'clock',
                class: 'text-amber-600 dark:text-amber-400',
                action: () => {
                    this.openEditPickupWindowModal(offer);
                },
            },
            {
                label: offer.isActive ? 'Pausar oferta' : 'Republicar oferta',
                svgIcon: offer.isActive ? 'ban' : 'check',
                class: offer.isActive
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-emerald-600 dark:text-emerald-400',
                action: () => {
                    this.openChangeStatusOfferModal(offer);
                },
            },
        ];
    }

    private loadCompanyOffers$(): Observable<MarketplaceOfferResponse> {
        const isActiveValue = this.filterOffersForm.controls.isActive.value;
        const where: Record<string, unknown> = {};
        if (isActiveValue === 'true') {
            where['isActive'] = true;
        } else if (isActiveValue === 'false') {
            where['isActive'] = false;
        }
        return this._expirationCoreService.getCompanyOffers(
            this.pageIndexOffers(),
            this.pageSizeOffers(),
            where,
            this.searchOffersControl.value,
        );
    }

    private loadCompanyOffersSummary$(): Observable<MonitorSummaryResponse[]> {
        return this._expirationCoreService.getCompanyOffersSummary();
    }
}
