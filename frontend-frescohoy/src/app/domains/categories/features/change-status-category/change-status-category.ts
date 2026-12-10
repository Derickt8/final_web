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
import type { Category } from '@/app/core/categories/category.types';
import { CategoriesService } from '@/app/core/services/categories.service';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-change-status-category',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
    templateUrl: './change-status-category.html',
    styleUrl: './change-status-category.css',
})
export class ChangeStatusCategoryComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<ChangeStatusCategoryComponent, boolean>,
        { optional: true },
    );
    private readonly _categoriesService = inject(CategoriesService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly categoryData = inject<Category>(MAT_DIALOG_DATA);

    protected readonly isSubmittingCategoryStatus = signal(false);
    protected readonly isCurrentlyActiveCategory = this.categoryData.isActive;
    protected readonly targetActiveCategory = !this.isCurrentlyActiveCategory;

    protected async confirmStatusChangeCategory(): Promise<void> {
        this.isSubmittingCategoryStatus.set(true);
        void this._ngxSpinnerService.show();
        try {
            await firstValueFrom(
                this.changeStatusCategory$(
                    this.categoryData.id,
                    this.targetActiveCategory,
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
            this.isSubmittingCategoryStatus.set(false);
        }
    }

    protected closeCategoryStatusModal(updated: boolean): void {
        this._dialogRef?.close(updated);
    }

    private changeStatusCategory$(
        id: string,
        isActive: boolean,
    ): Observable<Category> {
        return this._categoriesService.changeStatus(id, isActive);
    }
}
