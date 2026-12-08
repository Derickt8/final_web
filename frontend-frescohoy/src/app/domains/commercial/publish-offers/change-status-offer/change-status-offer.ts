import type { Observable } from 'rxjs';
import type { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
import type { LiquidationOffer } from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import { ExpirationCoreService } from '@/app/core/inventory/expiration-core-service/expiration-core.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-change-status-offer',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatButtonModule, MatIconModule],
    templateUrl: './change-status-offer.html',
})
export class ChangeStatusOfferComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusOfferComponent>,
        { optional: true },
    );
    private readonly _expirationCoreService = inject(ExpirationCoreService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly offerData = inject<LiquidationOffer>(MAT_DIALOG_DATA);

    protected readonly isSubmittingOfferStatus = signal(false);
    protected readonly isCurrentlyActive = this.offerData.isActive;
    protected readonly targetIsActive = !this.isCurrentlyActive;

    protected async confirmStatusChangeOffer(): Promise<void> {
        if (!this.offerData.id || this.isSubmittingOfferStatus()) {
            return;
        }
        this.isSubmittingOfferStatus.set(true);
        this._spinner.show();
        try {
            const updatedOffer = await firstValueFrom(
                this.changeStatus$(
                    this.offerData.id,
                    this.targetIsActive,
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
                `La oferta del lote "${this.offerData.lot?.lotCode ?? ''}" fue ${updatedOffer.isActive ? 'publicada en tienda' : 'pausada'} correctamente.`,
            );
            this._dialogRef?.close(updatedOffer);
        } finally {
            this.isSubmittingOfferStatus.set(false);
        }
    }

    protected closeStatusOfferModal(): void {
        this._dialogRef?.close();
    }

    private changeStatus$(
        idOffer: string,
        isActive: boolean,
    ): Observable<LiquidationOffer> {
        return this._expirationCoreService.changeOfferStatus(idOffer, isActive);
    }
}
