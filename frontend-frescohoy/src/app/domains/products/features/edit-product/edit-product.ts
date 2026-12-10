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
import type { EditProductDialogData } from '@/app/domains/products/utils/product-form.helper';
import { ProductsService } from '@/app/core/services/products.service';
import { validateAndBuildProductPayload } from '@/app/domains/products/utils/product-form.helper';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-product',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './edit-product.html',
    styleUrl: './edit-product.css',
})
export class EditProductComponent {
    private readonly _dialogRef = inject(MatDialogRef<EditProductComponent>);
    private readonly _service = inject(ProductsService);
    protected readonly data = inject<EditProductDialogData>(MAT_DIALOG_DATA);
    protected readonly existing = this.data.product;
    protected readonly name = signal(this.existing.name);
    protected readonly description = signal(this.existing.description ?? '');
    protected readonly categoryId = signal(this.existing.categoryId);
    protected readonly unitId = signal(this.existing.unitId);
    protected readonly price = signal<number | string>(
        Number(this.existing.price),
    );
    protected readonly isPerishable = signal(this.existing.isPerishable);
    protected readonly saving = signal(false);

    protected close(saved: boolean): void {
        this._dialogRef.close(saved);
    }

    protected async save(event: Event): Promise<void> {
        event.preventDefault();
        const result = validateAndBuildProductPayload({
            name: this.name(),
            description: this.description(),
            price: this.price(),
            isPerishable: this.isPerishable(),
            categoryId: this.categoryId(),
            unitId: this.unitId(),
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
