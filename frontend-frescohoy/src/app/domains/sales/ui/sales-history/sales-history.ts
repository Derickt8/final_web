import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { Sale } from '@/app/core/services/sales.service';

@Component({
    selector: 'app-sales-history',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatIconModule],
    templateUrl: './sales-history.html',
    styleUrl: './sales-history.css',
})
export class SalesHistoryComponent {
    readonly sales = input.required<Sale[]>();
    readonly loading = input<boolean>(false);

    protected formatMoney(val: string | number): string {
        const parsed = Number(val);
        return Number.isFinite(parsed) ? parsed.toFixed(2) : String(val);
    }

    protected hasDiscount(percent: string): boolean {
        return Number(percent) > 0;
    }

    protected formatDateTime(iso: string): string {
        if (!iso) {
            return '—';
        }
        return iso.replace('T', ' ').slice(0, 16);
    }
}
