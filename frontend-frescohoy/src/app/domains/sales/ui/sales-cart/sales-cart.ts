import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import type { InventoryItem } from '@/app/core/inventory/inventory.types';
import type { PaymentMethod } from '@/app/core/payment-methods/payment-method.types';
import type { CartLine } from '@/app/core/sales/sale.types';
import type {
    CustomSelectOption,
    CustomSelectValue,
} from '@/app/core/utils/index.type';
import { CustomSelectComponent } from '@/custom-components/forms/custom-select/custom-select.component';

@Component({
    selector: 'app-sales-cart',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule, CustomSelectComponent],
    templateUrl: './sales-cart.html',
    styleUrl: './sales-cart.css',
})
export class SalesCartComponent {
    readonly paymentMethods = input.required<PaymentMethod[]>();
    readonly availableInventory = input.required<InventoryItem[]>();
    readonly paymentMethodId = input.required<string>();
    readonly cartLines = input.required<CartLine[]>();
    readonly isSubmittingSale = input<boolean>(false);

    readonly paymentMethodChange = output<string>();
    readonly paymentMethodSearchChange = output<string>();
    readonly inventorySearchChange = output<string>();
    readonly addLine = output<void>();
    readonly removeLine = output<number>();
    readonly lineInventoryChange = output<{
        inventoryId: string;
        key: number;
    }>();
    readonly lineQuantityChange = output<{
        key: number;
        quantity: number | string;
    }>();
    readonly previewClick = output<void>();
    readonly confirmClick = output<void>();

    protected readonly paymentMethodOptions = computed<CustomSelectOption[]>(
        () =>
            this.paymentMethods().map((pm) => ({
                label: pm.name,
                value: pm.id,
            })),
    );

    protected readonly inventoryOptions = computed<CustomSelectOption[]>(() =>
        this.availableInventory().map((inv) => ({
            label: this.formatInventoryOptionLabel(inv),
            value: inv.id,
        })),
    );

    protected onSelectPaymentMethod(value: CustomSelectValue): void {
        this.paymentMethodChange.emit(typeof value === 'string' ? value : '');
    }

    protected onSelectInventoryLine(
        key: number,
        value: CustomSelectValue,
    ): void {
        this.lineInventoryChange.emit({
            key,
            inventoryId: typeof value === 'string' ? value : '',
        });
    }

    private formatInventoryOptionLabel(inv: InventoryItem): string {
        const parsed = Number(inv.product.price);
        const price = Number.isFinite(parsed)
            ? parsed.toFixed(2)
            : String(inv.product.price);
        const base = `${inv.product.name} (${inv.product.unit.name}) · Stock: ${inv.stock} · $ ${price}`;
        if (inv.product.isPerishable && inv.daysToExpire !== null) {
            return `${base} · Caduca: ${inv.daysToExpire}d`;
        }
        return base;
    }
}
