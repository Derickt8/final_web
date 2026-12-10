import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { SalePreviewResult } from '@/app/core/services/sales.service';

@Component({
    selector: 'app-sales-preview',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatIconModule],
    templateUrl: './sales-preview.html',
    styleUrl: './sales-preview.css',
})
export class SalesPreviewComponent {
    readonly preview = input<SalePreviewResult | null>(null);

    protected formatMoney(val: string | number): string {
        const parsed = Number(val);
        return Number.isFinite(parsed) ? parsed.toFixed(2) : String(val);
    }

    protected hasDiscount(percent: string): boolean {
        return Number(percent) > 0;
    }
}
