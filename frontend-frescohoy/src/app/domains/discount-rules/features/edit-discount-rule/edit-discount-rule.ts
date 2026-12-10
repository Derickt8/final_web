import type { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    FormField,
    form,
    max,
    maxLength,
    min,
    required,
    submit,
    validate,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogModule,
    MatDialogRef,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgxSpinnerService } from 'ngx-spinner';
import { finalize, firstValueFrom, forkJoin, timeout } from 'rxjs';
import type { CategoryResponse } from '@/app/core/categories/category.types';
import type { DiscountRule } from '@/app/core/discount-rules/discount-rule.types';
import type { PaymentMethodResponse } from '@/app/core/payment-methods/payment-method.types';
import type { UnitResponse } from '@/app/core/units/unit.types';
import type { CustomSelectOption } from '@/app/core/utils/index.type';
import { CategoriesService } from '@/app/core/services/categories.service';
import { DiscountRulesService } from '@/app/core/services/discount-rules.service';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { UnitsService } from '@/app/core/services/units.service';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-edit-discount-rule',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        FormField,
        CustomSelectComponent,
    ],
    templateUrl: './edit-discount-rule.html',
    styleUrl: './edit-discount-rule.css',
})
export class EditDiscountRuleComponent implements OnInit {
    private readonly _dialogRef = inject(
        MatDialogRef<EditDiscountRuleComponent, boolean>,
        { optional: true },
    );
    private readonly _discountRulesService = inject(DiscountRulesService);
    private readonly _categoriesService = inject(CategoriesService);
    private readonly _unitsService = inject(UnitsService);
    private readonly _paymentMethodsService = inject(PaymentMethodsService);
    private readonly _ngxSpinnerService = inject(NgxSpinnerService);
    private readonly _destroyRef = inject(DestroyRef);
    protected readonly existingDiscountRule =
        inject<DiscountRule>(MAT_DIALOG_DATA);

    protected readonly isSubmittingDiscountRule = signal(false);
    protected readonly selectorPageIndexDiscountRule = signal(1);
    protected readonly selectorPageSizeDiscountRule = signal(10);
    protected readonly categoryOptionsDiscountRule = signal<
        CustomSelectOption[]
    >(
        this.existingDiscountRule.category
            ? [
                  {
                      label: this.existingDiscountRule.category.name,
                      value: this.existingDiscountRule.category.id,
                  },
              ]
            : [],
    );
    protected readonly unitOptionsDiscountRule = signal<CustomSelectOption[]>(
        this.existingDiscountRule.unit
            ? [
                  {
                      label: this.existingDiscountRule.unit.name,
                      value: this.existingDiscountRule.unit.id,
                  },
              ]
            : [],
    );
    protected readonly paymentMethodOptionsDiscountRule = signal<
        CustomSelectOption[]
    >(
        this.existingDiscountRule.paymentMethod
            ? [
                  {
                      label: this.existingDiscountRule.paymentMethod.name,
                      value: this.existingDiscountRule.paymentMethod.id,
                  },
              ]
            : [],
    );

    protected readonly editDiscountRuleModel = signal({
        name: this.existingDiscountRule.name,
        discountPercent: Number(
            this.existingDiscountRule.discountPercent,
        ) as number | null,
        categoryId: this.existingDiscountRule.categoryId ?? '',
        unitId: this.existingDiscountRule.unitId ?? '',
        paymentMethodId: this.existingDiscountRule.paymentMethodId ?? '',
        minQuantity: this.existingDiscountRule.minQuantity,
        maxDaysToExpire: this.existingDiscountRule.maxDaysToExpire,
    });

    protected readonly editDiscountRuleForm = form(
        this.editDiscountRuleModel,
        (field) => {
            required(field.name, {
                message: 'El nombre de la regla es obligatorio',
            });
            maxLength(field.name, 150, { message: 'Máximo 150 caracteres' });
            required(field.discountPercent, {
                message: 'El porcentaje de descuento es obligatorio',
            });
            min(field.discountPercent, 0.01, {
                message: 'Debe ser mayor a 0',
            });
            max(field.discountPercent, 100, {
                message: 'No puede superar 100%',
            });
            validate(field.minQuantity, ({ value }) => {
                const current = value();
                if (
                    current !== null &&
                    (!Number.isInteger(current) || current < 1)
                ) {
                    return {
                        kind: 'minInteger',
                        message: 'Debe ser un entero mayor o igual a 1',
                    };
                }
                return null;
            });
            validate(field.maxDaysToExpire, ({ value }) => {
                const current = value();
                if (
                    current !== null &&
                    (!Number.isInteger(current) || current < 0)
                ) {
                    return {
                        kind: 'nonNegativeInteger',
                        message: 'Debe ser un entero mayor o igual a 0',
                    };
                }
                return null;
            });
        },
    );

    ngOnInit(): void {
        this.loadInitialDataDiscountRule();
    }

    protected loadInitialDataDiscountRule(): void {
        void this._ngxSpinnerService.show();
        forkJoin({
            categories: this.loadCategoriesDiscountRule$(
                this.selectorPageIndexDiscountRule(),
                this.selectorPageSizeDiscountRule(),
                '',
            ),
            units: this.loadUnitsDiscountRule$(
                this.selectorPageIndexDiscountRule(),
                this.selectorPageSizeDiscountRule(),
                '',
            ),
            paymentMethods: this.loadPaymentMethodsDiscountRule$(
                this.selectorPageIndexDiscountRule(),
                this.selectorPageSizeDiscountRule(),
                '',
            ),
        })
            .pipe(
                timeout(15000),
                finalize(() => void this._ngxSpinnerService.hide()),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: ({ categories, units, paymentMethods }) => {
                    this.categoryOptionsDiscountRule.set(
                        this.mergeCurrentOption(
                            categories.data.map((cat) => ({
                                label: cat.name,
                                value: cat.id,
                            })),
                            this.existingDiscountRule.category,
                        ),
                    );
                    this.unitOptionsDiscountRule.set(
                        this.mergeCurrentOption(
                            units.data.map((unit) => ({
                                label: unit.name,
                                value: unit.id,
                            })),
                            this.existingDiscountRule.unit,
                        ),
                    );
                    this.paymentMethodOptionsDiscountRule.set(
                        this.mergeCurrentOption(
                            paymentMethods.data.map((pm) => ({
                                label: pm.name,
                                value: pm.id,
                            })),
                            this.existingDiscountRule.paymentMethod,
                        ),
                    );
                },
                error: (error: HttpErrorResponse) => {
                    void SwalAlertService.showError(
                        ErrorUtils.getErrorMessage(error),
                    );
                },
            });
    }

    protected onSearchCategoriesDiscountRule(term: string): void {
        this.selectorPageIndexDiscountRule.set(1);
        this.loadCategoriesDiscountRule$(
            this.selectorPageIndexDiscountRule(),
            this.selectorPageSizeDiscountRule(),
            term,
        )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((res) => {
                this.categoryOptionsDiscountRule.set(
                    res.data.map((cat) => ({
                        label: cat.name,
                        value: cat.id,
                    })),
                );
            });
    }

    protected onSearchUnitsDiscountRule(term: string): void {
        this.selectorPageIndexDiscountRule.set(1);
        this.loadUnitsDiscountRule$(
            this.selectorPageIndexDiscountRule(),
            this.selectorPageSizeDiscountRule(),
            term,
        )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((res) => {
                this.unitOptionsDiscountRule.set(
                    res.data.map((unit) => ({
                        label: unit.name,
                        value: unit.id,
                    })),
                );
            });
    }

    protected onSearchPaymentMethodsDiscountRule(term: string): void {
        this.selectorPageIndexDiscountRule.set(1);
        this.loadPaymentMethodsDiscountRule$(
            this.selectorPageIndexDiscountRule(),
            this.selectorPageSizeDiscountRule(),
            term,
        )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((res) => {
                this.paymentMethodOptionsDiscountRule.set(
                    res.data.map((pm) => ({
                        label: pm.name,
                        value: pm.id,
                    })),
                );
            });
    }

    protected saveDiscountRule(event: Event): void {
        event.preventDefault();
        void submit(this.editDiscountRuleForm, {
            action: async () => {
                const model = this.editDiscountRuleModel();
                const trimmedName = model.name.trim();
                if (!trimmedName || model.discountPercent === null) {
                    return;
                }
                const payload: Partial<DiscountRule> = {
                    name: trimmedName,
                    discountPercent: model.discountPercent,
                    categoryId: model.categoryId || null,
                    unitId: model.unitId || null,
                    paymentMethodId: model.paymentMethodId || null,
                    minQuantity: model.minQuantity,
                    maxDaysToExpire: model.maxDaysToExpire,
                };

                this.isSubmittingDiscountRule.set(true);
                void this._ngxSpinnerService.show();
                try {
                    await firstValueFrom(
                        this.updateDiscountRule$(
                            this.existingDiscountRule.id,
                            payload,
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
                    this.isSubmittingDiscountRule.set(false);
                }
            },
            onInvalid: () => {
                this.editDiscountRuleForm.name().markAsTouched();
                this.editDiscountRuleForm.discountPercent().markAsTouched();
                this.editDiscountRuleForm.minQuantity().markAsTouched();
                this.editDiscountRuleForm.maxDaysToExpire().markAsTouched();
            },
        });
    }

    protected closeDiscountRuleModal(saved: boolean): void {
        this._dialogRef?.close(saved);
    }

    private mergeCurrentOption(
        options: CustomSelectOption[],
        current: { id: string; isActive: boolean; name: string } | null,
    ): CustomSelectOption[] {
        if (!current || options.some((opt) => opt.value === current.id)) {
            return options;
        }
        return [
            {
                label: current.isActive
                    ? current.name
                    : `${current.name} (Inactivo)`,
                value: current.id,
            },
            ...options,
        ];
    }

    private loadCategoriesDiscountRule$(
        page: number,
        limit: number,
        search: string,
    ): Observable<CategoryResponse> {
        return this._categoriesService.findAll(
            page,
            limit,
            { isActive: true },
            search,
        );
    }

    private loadUnitsDiscountRule$(
        page: number,
        limit: number,
        search: string,
    ): Observable<UnitResponse> {
        return this._unitsService.findAll(
            page,
            limit,
            { isActive: true },
            search,
        );
    }

    private loadPaymentMethodsDiscountRule$(
        page: number,
        limit: number,
        search: string,
    ): Observable<PaymentMethodResponse> {
        return this._paymentMethodsService.findAll(
            page,
            limit,
            { isActive: true },
            search,
        );
    }

    private updateDiscountRule$(
        id: string,
        payload: Partial<DiscountRule>,
    ): Observable<DiscountRule> {
        return this._discountRulesService.update(id, payload);
    }
}
