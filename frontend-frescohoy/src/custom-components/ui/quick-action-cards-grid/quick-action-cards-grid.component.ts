import { CommonModule } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    EventEmitter,
    Input,
    Output,
} from '@angular/core';
import {
    QuickActionCardItem,
    QuickActionCardVariantStyle,
} from '@/app/core/utils/index.type';

@Component({
    selector: 'app-quick-action-cards-grid',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
    ],
    templateUrl: './quick-action-cards-grid.component.html',
    styleUrl: './quick-action-cards-grid.component.scss',
})
export class QuickActionCardsGridComponent {

    @Input()
    items: QuickActionCardItem<any>[] = [];

    @Input()
    gridClass = 'grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8';

    @Input()
    variantStyles: Partial<Record<string, QuickActionCardVariantStyle>> = {};

    @Output()
    readonly cardClick = new EventEmitter<QuickActionCardItem<any>>();

    onCardClick(
        item: QuickActionCardItem<any>,
    ): void {
        if (item.disabled) {
            return;
        }

        this.cardClick.emit(item);
    }

    getCardBgClass(
        item: QuickActionCardItem<any>,
    ): string {
        if (item.customBgClass) {
            return item.customBgClass;
        }

        const variant = item.variant || 'blue';

        return this.variantStyles[variant]?.bg || '';
    }

    getIconBgClass(
        item: QuickActionCardItem<any>,
    ): string {
        if (item.customIconBgClass) {
            return item.customIconBgClass;
        }

        const variant = item.variant || 'blue';

        return this.variantStyles[variant]?.iconBg || '';
    }

    getIconColorClass(
        item: QuickActionCardItem<any>,
    ): string {
        if (item.customIconColorClass) {
            return item.customIconColorClass;
        }

        const variant = item.variant || 'blue';

        return this.variantStyles[variant]?.iconColor || '';
    }

    trackByFn(
        index: number,
        item: QuickActionCardItem<any>,
    ): string | number {
        return item.id ?? index;
    }
}