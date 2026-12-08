import type { Observable } from 'rxjs';
import type { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
    form,
    FormField,
    maxLength,
    required,
    submit,
} from '@angular/forms/signals';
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
import type { Category } from '@/app/core/inventory/category-service/category.types';
import { CategoryService } from '@/app/core/inventory/category-service/category.service';
import { RichTextEditorCustomComponent } from '@/custom-components/rich-text-editor-custom/rich-text-editor-custom';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-create-edit-category',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatButtonModule,
        MatIconModule,
        FormField,
        RichTextEditorCustomComponent,
    ],
    templateUrl: './create-edit-category.html',
})
export class CreateEditCategoryComponent {
    private readonly _dialogRef = inject(
        MatDialogRef<CreateEditCategoryComponent>,
        { optional: true },
    );
    private readonly _categoryService = inject(CategoryService);
    private readonly _spinner = inject(NgxSpinnerService);
    protected readonly existingCategoryData = inject<Category | null>(
        MAT_DIALOG_DATA,
        { optional: true },
    );

    protected readonly isEditModeCategory = Boolean(
        this.existingCategoryData?.id,
    );
    protected readonly isSubmittingCategory = signal(false);

    protected readonly categoryFormModel = signal({
        code: this.existingCategoryData?.code ?? '',
        name: this.existingCategoryData?.name ?? '',
        description: this.existingCategoryData?.description ?? '',
        isActive: this.existingCategoryData?.isActive ?? true,
    });

    protected readonly categoryForm = form(
        this.categoryFormModel,
        (formField) => {
            required(formField.code, {
                message: 'Debe ingresar el código de la categoría',
            });
            maxLength(formField.code, 50, {
                message: 'Máximo 50 caracteres',
            });
            required(formField.name, {
                message: 'Debe ingresar el nombre de la categoría',
            });
            maxLength(formField.name, 100, {
                message: 'Máximo 100 caracteres',
            });
        },
    );

    protected handleCategoryCodeInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.categoryFormModel.update((current) => ({
            ...current,
            code: input.value.toUpperCase(),
        }));
    }

    protected onCategoryDescriptionChange(value: string): void {
        this.categoryFormModel.update((current) => ({
            ...current,
            description: value,
        }));
    }

    protected toggleCategoryActive(): void {
        this.categoryFormModel.update((current) => ({
            ...current,
            isActive: !current.isActive,
        }));
    }

    protected saveCategory(event: Event): void {
        event.preventDefault();
        void submit(this.categoryForm, async () => {
            this.isSubmittingCategory.set(true);
            this._spinner.show();
            try {
                const model = this.categoryFormModel();
                const plainDescription = this.getPlainTextFromHtml(
                    model.description,
                );
                const payload: Omit<
                    Category,
                    'id' | 'idCompany' | 'createdAt' | 'updatedAt'
                > = {
                    code: model.code.trim().toUpperCase(),
                    name: model.name.trim(),
                    description: plainDescription || null,
                    isActive: model.isActive,
                };

                const request$ =
                    this.isEditModeCategory && this.existingCategoryData?.id
                        ? this.updateCategory$(
                              this.existingCategoryData.id,
                              payload,
                          )
                        : this.createCategory$(payload);

                const savedCategory = await firstValueFrom(
                    request$.pipe(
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
                    this.isEditModeCategory
                        ? `Categoría "${savedCategory.name}" actualizada correctamente.`
                        : `Categoría "${savedCategory.name}" creada correctamente.`,
                );
                this._dialogRef?.close(savedCategory);
            } finally {
                this.isSubmittingCategory.set(false);
            }
        });
    }

    protected closeCategoryModal(): void {
        this._dialogRef?.close();
    }

    private getPlainTextFromHtml(value: string): string {
        return value
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    private createCategory$(
        payload: Omit<Category, 'id' | 'idCompany' | 'createdAt' | 'updatedAt'>,
    ): Observable<Category> {
        return this._categoryService.create(payload);
    }

    private updateCategory$(
        id: string,
        payload: Partial<Category>,
    ): Observable<Category> {
        return this._categoryService.update(id, payload);
    }
}
