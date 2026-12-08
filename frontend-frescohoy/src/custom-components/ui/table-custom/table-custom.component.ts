import { CommonModule } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    Input,
    ViewChild,
    signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
    MatSort,
    MatSortModule,
} from '@angular/material/sort';
import {
    MatTableDataSource,
    MatTableModule,
} from '@angular/material/table';

import {
    ColumnDef,
} from '@/app/core/utils/index.type';

@Component({
    selector: 'app-table-custom',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        MatButtonModule,
        MatIconModule,
        MatSortModule,
        MatTableModule,
    ],
    templateUrl: './table-custom.component.html',
    styleUrl: './table-custom.component.scss',
})
export class TableCustomComponent implements AfterViewInit {

    @ViewChild(MatSort)
    private matSort!: MatSort;

    @Input()
    dataSource = new MatTableDataSource<any>();

    @Input()
    displayedColumns: string[] = [];

    @Input()
    columnDefs: ColumnDef<any>[] = [];

    /**
     * Guarda las celdas expandidas.
     *
     * Ejemplo:
     * product-id::description
     */
    readonly expandedCells = signal<ReadonlySet<string>>(
        new Set<string>(),
    );

    ngAfterViewInit(): void {
        this.dataSource.sort = this.matSort;
    }

    getNestedPropertyCustom(
        element: unknown,
        field: string,
    ): unknown {
        return field
            .split('.')
            .reduce<unknown>(
                (
                    currentValue,
                    property,
                ) => {
                    if (
                        currentValue === null ||
                        currentValue === undefined ||
                        typeof currentValue !== 'object'
                    ) {
                        return undefined;
                    }

                    return (
                        currentValue as Record<string, unknown>
                    )[property];
                },
                element,
            );
    }

    trackByFn(
        index: number,
        item: {
            id?: string | number;
        },
    ): string | number {
        return item.id ?? index;
    }

    isCellExpanded(
        row: Record<string, unknown>,
        field: string,
    ): boolean {
        const cellKey =
            this.getCellKey(row, field);

        return this.expandedCells()
            .has(cellKey);
    }

    toggleExpandableCell(
        event: MouseEvent,
        row: Record<string, unknown>,
        field: string,
    ): void {
        event.preventDefault();
        event.stopPropagation();

        const cellKey =
            this.getCellKey(row, field);

        this.expandedCells.update(
            (currentCells) => {
                const updatedCells =
                    new Set(currentCells);

                if (updatedCells.has(cellKey)) {
                    updatedCells.delete(cellKey);
                } else {
                    updatedCells.add(cellKey);
                }

                return updatedCells;
            },
        );
    }

    private getCellKey(
        row: Record<string, unknown>,
        field: string,
    ): string {
        const rowKey =
            row['id'] ??
            row['code'] ??
            row['recordNumber'];

        return `${String(rowKey)}::${field}`;
    }
}