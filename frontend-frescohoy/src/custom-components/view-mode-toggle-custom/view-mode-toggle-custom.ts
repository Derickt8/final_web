import {
    ChangeDetectionStrategy,
    Component,
    input,
    output,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type ViewMode = 'list' | 'grid';

@Component({
    selector: 'app-view-mode-toggle-custom',
    standalone: true,
    imports: [
        MatIconModule,
    ],
    templateUrl: './view-mode-toggle-custom.html',
    styleUrl: './view-mode-toggle-custom.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewModeToggleCustomComponent {
    readonly value = input<ViewMode>('list');
    readonly ariaLabel = input<string>('Cambiar modo de visualización');
    readonly valueChange = output<ViewMode>();
    selectViewMode(mode: ViewMode): void {
        if (this.value() === mode) {
            return;
        }
        this.valueChange.emit(mode);
    }
}