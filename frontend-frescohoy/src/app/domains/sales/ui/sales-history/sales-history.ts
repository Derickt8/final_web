import { DatePipe, DecimalPipe } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    input,
    output,
} from '@angular/core';
import type { FormControl } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import type { Sale } from '@/app/core/sales/sale.types';
import { SearchCustomComponent } from '@/custom-components/forms/search-custom/search-custom.component';
import { PaginatorComponent } from '@/custom-components/ui/paginator-custom/paginator.component';

@Component({
    selector: 'app-sales-history',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DatePipe,
        DecimalPipe,
        MatIconModule,
        SearchCustomComponent,
        PaginatorComponent,
    ],
    templateUrl: './sales-history.html',
    styleUrl: './sales-history.css',
})
export class SalesHistoryComponent {
    readonly sales = input.required<Sale[]>();
    readonly isLoadingSales = input<boolean>(false);
    readonly totalRecordsSales = input<number>(0);
    readonly pageIndexSales = input<number>(1);
    readonly pageSizeSales = input<number>(10);
    readonly searchSalesControl = input.required<FormControl<string>>();

    readonly pageChange = output<number>();
    readonly pageSizeChange = output<number>();

    protected hasDiscountSale(percent: string): boolean {
        return Number(percent) > 0;
    }
}
