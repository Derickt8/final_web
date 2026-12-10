import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type { CreateInventoryDialogData } from '@/app/domains/inventory/utils/inventory-form.helper';
import { InventoryService } from '@/app/core/services/inventory.service';
import { validateAndBuildInventoryPayload } from '@/app/domains/inventory/utils/inventory-form.helper';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-create-inventory',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './create-inventory.html',
    styleUrl: './create-inventory.css',
})
export class CreateInventoryComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<CreateInventoryComponent>,
    );
    private readonly _service = inject(InventoryService);
    protected readonly data =
        inject<CreateInventoryDialogData>(MAT_DIALOG_DATA);
    protected readonly productId = signal('');
    protected readonly stock = signal<number | string>('');
    protected readonly expirationDate = signal('');
    protected readonly saving = signal(false);

    protected readonly selectedProduct = computed(
        () =>
            this.data.products.find((p) => p.id === this.productId()) ?? null,
    );

    protected readonly isPerishable = computed(
        () => this.selectedProduct()?.isPerishable ?? false,
    );

    protected onProductChange(newProductId: string): void {
        this.productId.set(newProductId);
        const prod = this.data.products.find((p) => p.id === newProductId);
        if (prod && !prod.isPerishable) {
            this.expirationDate.set('');
        }
    }

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        const result = validateAndBuildInventoryPayload({
            productId: this.productId(),
            stock: this.stock(),
            expirationDate: this.expirationDate(),
            isPerishable: this.isPerishable(),
        });
        if (!result.ok) {
            void SwalAlertService.showWarning(result.error);
            return;
        }

        this.saving.set(true);
        try {
            await firstValueFrom(this._service.create(result.payload));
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
