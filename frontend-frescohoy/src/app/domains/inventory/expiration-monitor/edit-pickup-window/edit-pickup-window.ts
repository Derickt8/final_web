import type { Observable } from 'rxjs';
import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import {
    form,
    FormField,
    required,
    submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgxSpinnerService } from 'ngx-spinner';
import {
    catchError,
    finalize,
    firstValueFrom,
    throwError,
    timeout,
} from 'rxjs';
import type {
    InventoryLot,
    LiquidationOffer,
} from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import { ExpirationCoreService } from '@/app/core/inventory/expiration-core-service/expiration-core.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-pickup-window',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatButtonModule,
        MatIconModule,
        FormField,
    ],
    templateUrl: './edit-pickup-window.html',
})
export class EditPickupWindowComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<EditPickupWindowComponent>,
        { optional: true },
    );
    private readonly _expirationCoreService = inject(ExpirationCoreService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly lotOfferData = inject<InventoryLot>(MAT_DIALOG_DATA);

    protected readonly isSubmittingPickupWindow = signal(false);
    protected readonly windowValidationError = signal<string | null>(null);
    protected readonly pickupWindowModel = signal({
        pickupStartLocal: this.toDateTimeLocalInput(
            this.lotOfferData.liquidationOffer?.pickupStartTime,
        ),
        pickupEndLocal: this.toDateTimeLocalInput(
            this.lotOfferData.liquidationOffer?.pickupEndTime,
        ),
    });

    protected readonly pickupWindowForm = form(
        this.pickupWindowModel,
        (formField) => {
            required(formField.pickupStartLocal, {
                message: 'Debe ingresar fecha y hora de inicio',
            });
            required(formField.pickupEndLocal, {
                message: 'Debe ingresar fecha y hora de fin',
            });
        },
    );

    protected savePickupWindow(event: Event): void {
        event.preventDefault();
        this.windowValidationError.set(null);
        const offerId = this.lotOfferData.liquidationOffer?.id;
        if (!offerId) {
            this.windowValidationError.set('El lote no tiene una oferta activa.');
            return;
        }
        const model = this.pickupWindowModel();
        const startDate = new Date(model.pickupStartLocal);
        const endDate = new Date(model.pickupEndLocal);
        if (
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(endDate.getTime()) ||
            endDate <= startDate
        ) {
            this.windowValidationError.set(
                'La hora de cierre de retiro debe ser posterior a la hora de apertura.',
            );
            return;
        }

        void submit(this.pickupWindowForm, async () => {
            this.isSubmittingPickupWindow.set(true);
            this._spinner.show();
            try {
                const updatedOffer = await firstValueFrom(
                    this.updatePickupWindow$(
                        offerId,
                        startDate.toISOString(),
                        endDate.toISOString(),
                    ).pipe(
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
                    'Horario de retiro personalizado actualizado en FrescoHoy.',
                );
                this._dialogRef?.close(updatedOffer);
            } finally {
                this.isSubmittingPickupWindow.set(false);
            }
        });
    }

    protected closePickupWindowModal(): void {
        this._dialogRef?.close();
    }

    private toDateTimeLocalInput(isoValue?: string): string {
        const parsed = isoValue ? new Date(isoValue) : new Date();
        const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
        const pad = (value: number): string => String(value).padStart(2, '0');
        return `${safeDate.getFullYear()}-${pad(safeDate.getMonth() + 1)}-${pad(safeDate.getDate())}T${pad(safeDate.getHours())}:${pad(safeDate.getMinutes())}`;
    }

    private updatePickupWindow$(
        idOffer: string,
        pickupStartTime: string,
        pickupEndTime: string,
    ): Observable<LiquidationOffer> {
        return this._expirationCoreService.updateOfferPickupWindow(
            idOffer,
            pickupStartTime,
            pickupEndTime,
        );
    }
}
