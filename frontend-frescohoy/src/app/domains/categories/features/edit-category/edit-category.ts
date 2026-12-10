import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from '@angular/core';
import {
    FormField,
    form,
    maxLength,
    required,
    submit,
} from '@angular/forms/signals';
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
    selector: 'app-edit-category',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        FormField,
    ],
    templateUrl: './edit-category.html',
    styleUrl: './edit-category.css',
})
export class EditCategoryComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<EditCategoryComponent, boolean>,
        { optional: true },
    );
    private readonly _categoriesService = inject(CategoriesService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    protected readonly existingCategory = inject<Category>(MAT_DIALOG_DATA);

    protected readonly isSubmittingCategory = signal(false);
    protected readonly editCategoryModel = signal({
        name: this.existingCategory.name,
    });

    protected readonly editCategoryForm = form(
        this.editCategoryModel,
        (field) => {
            required(field.name, { message: 'El nombre es obligatorio' });
            maxLength(field.name, 100, { message: 'Máximo 100 caracteres' });
        },
    );

    protected saveCategory(event: Event): void {
        event.preventDefault();
        void submit(this.editCategoryForm, {
            action: async () => {
                const trimmedName = this.editCategoryModel().name.trim();
                if (!trimmedName) {
                    void SwalAlertService.showWarning(
                        'El nombre es obligatorio.',
                    );
                    return;
                }
                this.isSubmittingCategory.set(true);
                void this._ngxSpinnerService.show();
                try {
                    await firstValueFrom(
                        this.updateCategory$(this.existingCategory.id, {
                            name: trimmedName,
                        }).pipe(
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
                    this.isSubmittingCategory.set(false);
                }
            },
            onInvalid: () => {
                this.editCategoryForm.name().markAsTouched();
            },
        });
    }

    protected closeCategoryModal(saved: boolean): void {
        this._dialogRef?.close(saved);
    }

    private updateCategory$(
        id: string,
        payload: Partial<Category>,
    ): Observable<Category> {
        return this._categoriesService.update(id, payload);
    }
}
