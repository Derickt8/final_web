import {NgIf} from '@angular/common';
import {Component, EventEmitter, Input, Output} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {MatIconModule} from '@angular/material/icon';
import {MatMenuModule} from '@angular/material/menu';
import {MatSelectModule} from '@angular/material/select';
import {MatTooltipModule} from '@angular/material/tooltip';

@Component({
    selector: 'app-paginator-custom',
    standalone: true,
    imports: [
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatButtonToggleModule,
        MatTooltipModule,
        MatSelectModule,
        NgIf,
    ],
    templateUrl: './paginator.component.html',
    styleUrl: './paginator.component.css',
})
export class PaginatorComponent {
    @Input() totalRecords!: number;
    @Input() pageSize!: number;
    @Input() pageIndex!: number;
    @Input() pageSizeOptions!: number[];
    @Output() pageChange = new EventEmitter<number>();
    @Output() pageSizeChange = new EventEmitter<number>();

    goToPage(page: number): void {
        const totalPages = Math.ceil(this.totalRecords / this.pageSize);
        if (page >= 1 && page <= totalPages) {
            this.pageChange.emit(page);
        }
    }

    getPageOptions(): number[] {
        const totalPages = Math.ceil(this.totalRecords / this.pageSize);
        const maxPages = 3;
        let startPage = Math.max(1, this.pageIndex - Math.floor(maxPages / 2));
        let endPage = startPage + maxPages - 1;

        if (endPage > totalPages) {
            endPage = totalPages;
            startPage = Math.max(1, endPage - maxPages + 1);
        }

        return Array.from(
            {length: endPage - startPage + 1},
            (_, i) => startPage + i
        );
    }

    hasMorePages(): boolean {
        const totalPages = Math.ceil(this.totalRecords / this.pageSize);
        return this.pageIndex < totalPages;
    }

    onPageSizeChange(event: any): void {
        this.pageSizeChange.emit(event.value);
    }
}
