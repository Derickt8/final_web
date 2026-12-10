import {
    ChangeDetectionStrategy,
    Component,
    input,
    output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import type { InventoryItem } from '@/app/core/services/inventory.service';
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import type { CartLine } from '@/app/domains/sales/models/cart-line.model';

@Component({
    selector: 'app-sales-cart',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './sales-cart.html',
    styleUrl: './sales-cart.css',
})
export class SalesCartComponent {
    readonly paymentMethods = input.required<PaymentMethod[]>();
    readonly availableInventory = input.required<InventoryItem[]>();
    readonly paymentMethodId = input.required<string>();
    readonly cartLines = input.required<CartLine[]>();
    readonly submitting = input<boolean>(false);

    readonly paymentMethodChange = output<string>();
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

    protected formatInventoryOption(inv: InventoryItem): string {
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
