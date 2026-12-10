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
import type { Product } from '@/app/core/products/product.types';
import { ProductsService } from '@/app/core/services/products.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-change-status-product',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
    templateUrl: './change-status-product.html',
    styleUrl: './change-status-product.css',
})
export class ChangeStatusProductComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusProductComponent, boolean>,
        { optional: true },
    );
    private readonly _productsService = inject(ProductsService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly productData = inject<Product>(MAT_DIALOG_DATA);

    protected readonly isSubmittingProductStatus = signal(false);
    protected readonly isCurrentlyActiveProduct = this.productData.isActive;
    protected readonly targetActiveProduct = !this.isCurrentlyActiveProduct;

    protected async confirmStatusChangeProduct(): Promise<void> {
        this.isSubmittingProductStatus.set(true);
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.changeStatusProduct$(
                    this.productData.id,
                    this.targetActiveProduct,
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
            this.isSubmittingProductStatus.set(false);
        }
    }

    protected closeProductStatusModal(updated: boolean): void {
        this._dialogRef?.close(updated);
    }

    private changeStatusProduct$(
        id: string,
        isActive: boolean,
    ): Observable<Product> {
        return this._productsService.changeStatus(id, isActive);
    }
}
