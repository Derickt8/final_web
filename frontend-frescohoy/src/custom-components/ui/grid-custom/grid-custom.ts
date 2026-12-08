import { CommonModule } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    input,
    signal,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
    GridCardItem,
    RowAction,
} from '@/app/core/utils/index.type';
import {
    ExpandToggleButtonCustom
} from "@/custom-components/expand-toggle-button-custom/expand-toggle-button-custom";

@Component({
    selector: 'app-grid-custom',
    standalone: true,
    imports: [
        CommonModule,
        MatIconModule,
        ExpandToggleButtonCustom,
    ],
    templateUrl: './grid-custom.html',
    styleUrl: './grid-custom.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GridCustomComponent<T = unknown> {
    readonly items = input<readonly GridCardItem<T>[]>([]);
    readonly loading = input<boolean>(false);
    readonly gridClass = input<string>('grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3');
    readonly loadingText = input<string>('Cargando información...');
    readonly emptyTitle = input<string>('No se encontraron registros');
    readonly emptyDescription = input<string>('Intenta cambiar la búsqueda o los filtros.');
    readonly emptyIcon = input<string>('package-search');
    private readonly expandedItemIds =
        signal<ReadonlySet<string | number>>(
            new Set<string | number>(),
        );

    isDescriptionExpanded(
        item: GridCardItem<T>,
    ): boolean {
        return this.expandedItemIds().has(
            item.id,
        );
    }

    shouldShowDescriptionToggle(
        item: GridCardItem<T>,
    ): boolean {
        const descriptionLength =
            item.description?.trim().length ?? 0;

        return descriptionLength >
            (item.descriptionLimit ?? 100);
    }

    toggleDescription(
        item: GridCardItem<T>,
    ): void {
        this.expandedItemIds.update(
            (currentIds) => {
                const updatedIds =
                    new Set(currentIds);

                if (updatedIds.has(item.id)) {
                    updatedIds.delete(item.id);
                } else {
                    updatedIds.add(item.id);
                }

                return updatedIds;
            },
        );
    }

    executeAction(
        event: MouseEvent,
        action: RowAction,
    ): void {
        event.preventDefault();
        event.stopPropagation();

        action.action();
    }
}