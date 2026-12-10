import type { Category } from '@/app/core/services/categories.service';
import type {
    Product,
    ProductPayload,
} from '@/app/core/services/products.service';
import type { Unit } from '@/app/core/services/units.service';

export type CreateProductDialogData = {
    categories: Category[];
    units: Unit[];
};

export type EditProductDialogData = {
    categories: Category[];
    product: Product;
    units: Unit[];
};

export type ProductFormValidationResult =
    | { error: string; ok: false }
    | { ok: true; payload: ProductPayload };

export function validateAndBuildProductPayload(input: {
    categoryId: string;
    description: string;
    isPerishable: boolean;
    name: string;
    price: number | string;
    unitId: string;
}): ProductFormValidationResult {
    const trimmedName = input.name.trim();
    const parsedPrice = Number(input.price);

    if (!trimmedName) {
        return { ok: false, error: 'El nombre es requerido.' };
    }
    if (!input.categoryId || !input.unitId) {
        return { ok: false, error: 'Selecciona una categoría y una unidad.' };
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        return { ok: false, error: 'El precio debe ser mayor a 0.' };
    }

    const trimmedDesc = input.description.trim();
    return {
        ok: true,
        payload: {
            name: trimmedName,
            ...(trimmedDesc ? { description: trimmedDesc } : {}),
            price: parsedPrice,
            isPerishable: input.isPerishable,
            categoryId: input.categoryId,
            unitId: input.unitId,
        },
    };
}
