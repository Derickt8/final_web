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
import type { CreateProductDialogData } from '@/app/domains/products/utils/product-form.helper';
import { ProductsService } from '@/app/core/services/products.service';
import { validateAndBuildProductPayload } from '@/app/domains/products/utils/product-form.helper';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-create-product',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './create-product.html',
    styleUrl: './create-product.css',
})
export class CreateProductComponent {
    private readonly _dialogRef = inject(MatDialogRef<CreateProductComponent>);
    private readonly _service = inject(ProductsService);
    protected readonly data = inject<CreateProductDialogData>(MAT_DIALOG_DATA);
    protected readonly name = signal('');
    protected readonly description = signal('');
    protected readonly categoryId = signal('');
    protected readonly unitId = signal('');
    protected readonly price = signal<number | string>('');
    protected readonly isPerishable = signal(false);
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
