import type { Observable } from 'rxjs';
import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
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
import type { Product } from '@/app/core/inventory/product-service/product.types';
import { ProductService } from '@/app/core/inventory/product-service/product.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-change-status-product',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatButtonModule,
        MatIconModule,
    ],
    templateUrl: './change-status-product.html',
})
export class ChangeStatusProductComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusProductComponent>,
        { optional: true },
    );
    private readonly _productService = inject(ProductService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly productData = inject<Product>(MAT_DIALOG_DATA);

    protected readonly isSubmittingProductStatus = signal(false);
    protected readonly isCurrentlyActive = this.productData.isActive;
    protected readonly targetIsActive = !this.isCurrentlyActive;

    protected async confirmStatusChangeProduct(): Promise<void> {
        if (!this.productData.id || this.isSubmittingProductStatus()) {
            return;
        }
        this.isSubmittingProductStatus.set(true);
        this._spinner.show();
        try {
            const updatedProduct = await firstValueFrom(
                this.changeStatus$(
                    this.productData.id,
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
                `El producto "${updatedProduct.name}" fue ${updatedProduct.isActive ? 'activado' : 'desactivado'} correctamente.`,
            );
            this._dialogRef?.close(updatedProduct);
        } finally {
            this.isSubmittingProductStatus.set(false);
        }
    }

    protected closeStatusProductModal(): void {
        this._dialogRef?.close();
    }

    private changeStatus$(id: string, isActive: boolean): Observable<Product> {
        return this._productService.changeStatus(id, isActive);
    }
}
