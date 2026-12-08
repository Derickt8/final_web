import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import {NgClass} from '@angular/common';
import {DataViewItem} from '@/app/core/utils/index.type';

@Component({
    selector: 'app-data-view-custom',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass],
    templateUrl: './data-view-custom.html',
    styleUrl: './data-view-custom.scss',
})
export class DataViewCustom {
    @Input() items: readonly DataViewItem[] = [];
    @Input() loading = false;
    @Input() containerClass = 'space-y-3';
    @Input() emptyTitle = 'No se encontraron registros';
    @Input() emptyDescription = 'No existen registros para mostrar.';
    @Input() pageIndex = 1;
    @Input() pageSize = 10;
    @Input() totalRecords = 0;

    isFirstRecord(index: number): boolean {
        return this.getGlobalIndex(index) === 0;
    }

    isLastRecord(index: number): boolean {
        return this.totalRecords > 0 && this.getGlobalIndex(index) === this.totalRecords - 1;
    }

    getItemCardClass(index: number): string {
        if (this.isFirstRecord(index)) return 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/15 dark:hover:bg-emerald-950/25';
        if (this.isLastRecord(index)) return 'border-amber-200 bg-amber-50/40 hover:bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/15 dark:hover:bg-amber-950/25';
        return 'border-gray-200 bg-white hover:bg-gray-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-900/70';
    }

    getSideValueClass(index: number): string {
        if (this.isFirstRecord(index)) return 'bg-emerald-100/60 dark:bg-emerald-950/30';
        if (this.isLastRecord(index)) return 'bg-amber-100/60 dark:bg-amber-950/30';
        return 'bg-gray-50 dark:bg-zinc-950';
    }

    getSideValueLabelClass(index: number): string {
        if (this.isFirstRecord(index)) return 'text-emerald-600 dark:text-emerald-400';
        if (this.isLastRecord(index)) return 'text-amber-600 dark:text-amber-400';
        return 'text-gray-400';
    }

    private getGlobalIndex(index: number): number {
        return (this.pageIndex - 1) * this.pageSize + index;
    }
}