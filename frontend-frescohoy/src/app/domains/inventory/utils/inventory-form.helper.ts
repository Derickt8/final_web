import type {
    InventoryItem,
    InventoryPayload,
} from '@/app/core/services/inventory.service';
import type { Product } from '@/app/core/services/products.service';

export type CreateInventoryDialogData = {
    products: Product[];
};

export type EditInventoryDialogData = {
    item: InventoryItem;
    products: Product[];
};

export type InventoryFormValidationResult =
    | { error: string; ok: false }
    | { ok: true; payload: InventoryPayload };

export function validateAndBuildInventoryPayload(input: {
    expirationDate: string;
    isPerishable: boolean;
    productId: string;
    stock: number | string;
}): InventoryFormValidationResult {
    if (!input.productId) {
        return { ok: false, error: 'Selecciona un producto.' };
    }
    const parsedStock = Number(input.stock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        return {
            ok: false,
            error: 'El stock debe ser un número entero mayor o igual a 0.',
        };
    }
    const rawDate = input.expirationDate.trim();
    if (input.isPerishable && !rawDate) {
        return {
            ok: false,
            error: 'Los productos perecibles requieren fecha de caducidad.',
        };
    }

    return {
        ok: true,
        payload: {
            productId: input.productId,
            stock: parsedStock,
            expirationDate: input.isPerishable ? rawDate : null,
        },
    };
}
