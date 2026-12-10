import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogModule,
    MatDialogRef,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgxSpinnerService } from 'ngx-spinner';
import { finalize, firstValueFrom, timeout } from 'rxjs';
import type { PaymentMethod } from '@/app/core/payment-methods/payment-method.types';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-change-status-payment-method',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
    templateUrl: './change-status-payment-method.html',
    styleUrl: './change-status-payment-method.css',
})
export class ChangeStatusPaymentMethodComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusPaymentMethodComponent, boolean>,
        { optional: true },
    );
    private readonly _paymentMethodsService = inject(PaymentMethodsService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly paymentMethodData =
        inject<PaymentMethod>(MAT_DIALOG_DATA);

    protected readonly isSubmittingPaymentMethodStatus = signal(false);
    protected readonly isCurrentlyActivePaymentMethod =
        this.paymentMethodData.isActive;
    protected readonly targetActivePaymentMethod =
        !this.isCurrentlyActivePaymentMethod;

    protected async confirmStatusChangePaymentMethod(): Promise<void> {
        this.isSubmittingPaymentMethodStatus.set(true);
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.changeStatusPaymentMethod$(
                    this.paymentMethodData.id,
                    this.targetActivePaymentMethod,
                ).pipe(
                    timeout(15000),
                    finalize(() => void this._ngxSpinnerService.hide()),
                ),
            );
            this._dialogRef?.close(true);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.isSubmittingPaymentMethodStatus.set(false);
        }
    }

    protected closePaymentMethodStatusModal(updated: boolean): void {
        this._dialogRef?.close(updated);
    }

    private changeStatusPaymentMethod$(
        id: string,
        isActive: boolean,
    ): Observable<PaymentMethod> {
        return this._paymentMethodsService.changeStatus(id, isActive);
    }
}
