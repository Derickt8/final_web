import { CommonModule } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    input,
    output,
    signal,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { MatTableDataSource } from '@angular/material/table';
import type {
    CellRenderResult,
    ColumnDef,
    RowAction,
} from '@/app/core/utils/index.type';

@Component({
    selector: 'app-table-custom',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommonModule, MatIconModule],
    templateUrl: './table-custom.component.html',
})
export class TableCustomComponent<T extends object> {
    readonly columnDefs = input.required<ColumnDef<T>[]>();
    readonly dataSource = input.required<MatTableDataSource<T>>();
    readonly isLoading = input<boolean>(false);
    readonly emptyMessage = input<string>('No hay registros disponibles.');
    readonly actionsHeader = input<string>('Acciones');
    readonly actionClick = output<{ action: RowAction; row: T }>();

    protected readonly tableRows = signal<T[]>([]);
    protected readonly hasActionsColumn = computed(() =>
        this.tableRows().some((row) => this.getRowActions(row).length > 0),
    );

    constructor() {
        effect((onCleanup) => {
            const source = this.dataSource();
            const subscription = source.connect().subscribe((rows) => {
                this.tableRows.set(rows);
            });
            onCleanup(() => {
                subscription.unsubscribe();
                source.disconnect();
            });
        });
    }

    protected trackRow(row: T, index: number): string | number {
        const record = row as Record<string, unknown>;
        if (typeof record['id'] === 'string' || typeof record['id'] === 'number') {
            return record['id'];
        }
        return index;
    }

    protected getCellResult(row: T, col: ColumnDef<T>): CellRenderResult | null {
        if (!col.cellRenderer) {
            return null;
        }
        return col.cellRenderer(row);
    }

    protected readRawField(row: T, field: Extract<keyof T, string>): string {
        const value = row[field];
        if (value === null || value === undefined) {
            return '—';
        }
        return String(value);
    }

    protected getRowActions(row: T): RowAction[] {
        const record = row as Record<string, unknown>;
        const actions = record['actions'];
        return Array.isArray(actions) ? (actions as RowAction[]) : [];
    }

    protected triggerAction(actionItem: RowAction, row: T): void {
        actionItem.action();
        this.actionClick.emit({ action: actionItem, row });
    }
}
