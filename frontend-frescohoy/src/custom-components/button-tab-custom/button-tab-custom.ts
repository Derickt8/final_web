import {
    ChangeDetectionStrategy,
    Component,
    input,
    output,
} from '@angular/core';
import { MatIcon } from '@angular/material/icon';

@Component({
    selector: 'app-button-tab-custom',
    standalone: true,
    imports: [
        MatIcon,
    ],
    templateUrl: './button-tab-custom.html',
    styleUrl: './button-tab-custom.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonTabCustomComponent {
    readonly title = input.required<string>();
    readonly active = input(false);
    readonly icon = input<string | null>(null);
    readonly controls = input<string | null>(null);
    readonly disabled = input(false);
    readonly selected = output<void>();
    protected selectTab(): void {
        if (this.disabled()) {
            return;
        }
        this.selected.emit();
    }
}