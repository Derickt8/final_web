import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

@Component({
    selector: 'app-paginator-custom',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatIconModule],
    templateUrl: './paginator.component.html',
})
export class PaginatorComponent {
    readonly totalRecords = input<number>(0);
    readonly pageSize = input<number>(10);
    readonly pageIndex = input<number>(1);
    readonly pageSizeOptions = input<number[]>([10, 25, 50, 100]);
    readonly pageChange = output<number>();
    readonly pageSizeChange = output<number>();

    protected readonly totalPages = computed(() =>
        Math.max(1, Math.ceil(this.totalRecords() / this.pageSize())),
    );

    protected readonly startRecord = computed(() => {
        if (this.totalRecords() === 0) {
            return 0;
        }
        return (this.pageIndex() - 1) * this.pageSize() + 1;
    });

    protected readonly endRecord = computed(() =>
        Math.min(this.totalRecords(), this.pageIndex() * this.pageSize()),
    );

    protected goToPage(nextPage: number): void {
        if (nextPage < 1 || nextPage > this.totalPages()) {
            return;
        }
        this.pageChange.emit(nextPage);
    }

    protected onPageSizeSelect(rawSize: number | string): void {
        const parsed = Number(rawSize);
        if (Number.isFinite(parsed) && parsed > 0) {
            this.pageSizeChange.emit(parsed);
        }
    }
}
