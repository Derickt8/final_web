import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type { EditDiscountRuleDialogData } from '@/app/domains/discount-rules/utils/discount-rule-form.helper';
import { DiscountRulesService } from '@/app/core/services/discount-rules.service';
import { validateAndBuildDiscountRulePayload } from '@/app/domains/discount-rules/utils/discount-rule-form.helper';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-discount-rule',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './edit-discount-rule.html',
    styleUrl: './edit-discount-rule.css',
})
export class EditDiscountRuleComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<EditDiscountRuleComponent>,
    );
    private readonly _service = inject(DiscountRulesService);
    protected readonly data =
        inject<EditDiscountRuleDialogData>(MAT_DIALOG_DATA);
    protected readonly existing = this.data.rule;
    protected readonly name = signal(this.existing.name);
    protected readonly discountPercent = signal<number | string>(
        Number(this.existing.discountPercent),
    );
    protected readonly categoryId = signal(this.existing.categoryId ?? '');
    protected readonly unitId = signal(this.existing.unitId ?? '');
    protected readonly paymentMethodId = signal(
        this.existing.paymentMethodId ?? '',
    );
    protected readonly minQuantity = signal<number | string>(
        this.existing.minQuantity ?? '',
    );
    protected readonly maxDaysToExpire = signal<number | string>(
        this.existing.maxDaysToExpire ?? '',
    );
    protected readonly saving = signal(false);

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        const result = validateAndBuildDiscountRulePayload({
            name: this.name(),
            discountPercent: this.discountPercent(),
            categoryId: this.categoryId(),
            unitId: this.unitId(),
            paymentMethodId: this.paymentMethodId(),
            minQuantity: this.minQuantity(),
            maxDaysToExpire: this.maxDaysToExpire(),
        });
        if (!result.ok) {
            void SwalAlertService.showWarning(result.error);
            return;
        }

        this.saving.set(true);
        try {
            await firstValueFrom(
                this._service.update(this.existing.id, result.payload),
            );
            this._dialogRef.close(true);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.saving.set(false);
        }
    }
}
