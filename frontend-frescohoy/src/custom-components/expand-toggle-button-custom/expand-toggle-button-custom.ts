import {
    ChangeDetectionStrategy,
    Component,
    input,
    output,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
    selector: 'app-expand-toggle-button-custom',
    standalone: true,
    imports: [
        MatIconModule,
    ],
    templateUrl: './expand-toggle-button-custom.html',
    styleUrl: './expand-toggle-button-custom.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpandToggleButtonCustom {
    readonly expanded = input<boolean>(false);
    readonly expandLabel = input<string>('Ver más...');
    readonly collapseLabel = input<string>('Ver menos');
    readonly icon = input<string>('chevron-down');
    readonly disabled = input<boolean>(false);
    readonly buttonClass = input<string>('');
    readonly toggleRequested = output<void>();
    onToggle(event: MouseEvent): void {
        event.preventDefault();
        event.stopPropagation();
        if (this.disabled()) {
            return;
        }
        this.toggleRequested.emit();
    }
}