import type { Category } from '@/app/core/services/categories.service';
import type {
    DiscountRule,
    DiscountRulePayload,
} from '@/app/core/services/discount-rules.service';
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import type { Unit } from '@/app/core/services/units.service';

export type CreateDiscountRuleDialogData = {
    categories: Category[];
    paymentMethods: PaymentMethod[];
    units: Unit[];
};

export type EditDiscountRuleDialogData = {
    categories: Category[];
    paymentMethods: PaymentMethod[];
    rule: DiscountRule;
    units: Unit[];
};

export type DiscountRuleFormValidationResult =
    | { error: string; ok: false }
    | { ok: true; payload: DiscountRulePayload };

export function validateAndBuildDiscountRulePayload(input: {
    categoryId: string;
    discountPercent: number | string;
    maxDaysToExpire: number | string;
    minQuantity: number | string;
    name: string;
    paymentMethodId: string;
    unitId: string;
}): DiscountRuleFormValidationResult {
    const trimmedName = input.name.trim();
    const parsedPercent = Number(input.discountPercent);

    if (!trimmedName) {
        return { ok: false, error: 'El nombre de la regla es requerido.' };
    }
    if (
        !Number.isFinite(parsedPercent) ||
        parsedPercent <= 0 ||
        parsedPercent > 100
    ) {
        return {
            ok: false,
            error: 'El porcentaje de descuento debe ser mayor a 0 y máximo 100.',
        };
    }

    const parsedMinQty =
        input.minQuantity === '' || input.minQuantity === null
            ? null
            : Number(input.minQuantity);
    if (
        parsedMinQty !== null &&
        (!Number.isInteger(parsedMinQty) || parsedMinQty < 1)
    ) {
        return {
            ok: false,
            error: 'La cantidad mínima debe ser un entero mayor o igual a 1.',
        };
    }

    const parsedMaxDays =
        input.maxDaysToExpire === '' || input.maxDaysToExpire === null
            ? null
            : Number(input.maxDaysToExpire);
    if (
        parsedMaxDays !== null &&
        (!Number.isInteger(parsedMaxDays) || parsedMaxDays < 0)
    ) {
        return {
            ok: false,
            error: 'Los días máximos para caducar deben ser un entero mayor o igual a 0.',
        };
    }

    return {
        ok: true,
        payload: {
            name: trimmedName,
            discountPercent: parsedPercent,
            categoryId: input.categoryId || null,
            unitId: input.unitId || null,
            paymentMethodId: input.paymentMethodId || null,
            minQuantity: parsedMinQty,
            maxDaysToExpire: parsedMaxDays,
        },
    };
}
