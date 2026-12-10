import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { CardVariant, StatCard } from '@/app/core/utils/index.type';

@Component({
    selector: 'app-card-custom',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatIconModule],
    templateUrl: './card-custom.component.html',
})
export class CardCustomComponent {
    readonly card = input.required<StatCard>();
    readonly variant = input<CardVariant>('default');
}
