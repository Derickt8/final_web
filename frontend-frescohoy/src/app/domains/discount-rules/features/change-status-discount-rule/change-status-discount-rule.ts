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
import type { DiscountRule } from '@/app/core/discount-rules/discount-rule.types';
import { DiscountRulesService } from '@/app/core/services/discount-rules.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-change-status-discount-rule',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
    templateUrl: './change-status-discount-rule.html',
    styleUrl: './change-status-discount-rule.css',
})
export class ChangeStatusDiscountRuleComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusDiscountRuleComponent, boolean>,
        { optional: true },
    );
    private readonly _discountRulesService = inject(DiscountRulesService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly discountRuleData =
        inject<DiscountRule>(MAT_DIALOG_DATA);

    protected readonly isSubmittingDiscountRuleStatus = signal(false);
    protected readonly isCurrentlyActiveDiscountRule =
        this.discountRuleData.isActive;
    protected readonly targetActiveDiscountRule =
        !this.isCurrentlyActiveDiscountRule;

    protected async confirmStatusChangeDiscountRule(): Promise<void> {
        this.isSubmittingDiscountRuleStatus.set(true);
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.changeStatusDiscountRule$(
                    this.discountRuleData.id,
                    this.targetActiveDiscountRule,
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
            this.isSubmittingDiscountRuleStatus.set(false);
        }
    }

    protected closeDiscountRuleStatusModal(updated: boolean): void {
        this._dialogRef?.close(updated);
    }

    private changeStatusDiscountRule$(
        id: string,
        isActive: boolean,
    ): Observable<DiscountRule> {
        return this._discountRulesService.changeStatus(id, isActive);
    }
}
