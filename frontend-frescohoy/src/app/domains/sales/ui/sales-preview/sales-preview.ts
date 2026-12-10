import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { SalePreviewResult } from '@/app/core/sales/sale.types';

@Component({
    selector: 'app-sales-preview',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DecimalPipe, MatIconModule],
    templateUrl: './sales-preview.html',
    styleUrl: './sales-preview.css',
})
export class SalesPreviewComponent {
    readonly previewSale = input<SalePreviewResult | null>(null);

    protected hasDiscountSale(percent: string): boolean {
        return Number(percent) > 0;
    }
}
