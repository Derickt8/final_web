import {
    ChangeDetectionStrategy,
    Component,
    input,
    output,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { ButtonCustomType } from '@/app/core/utils/button-custom.type';

@Component({
    selector: 'app-button-create-custom',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatIconModule],
    templateUrl: './button-create-custom.component.html',
})
export class ButtonCreateCustomComponent {
    readonly config = input.required<ButtonCustomType>();
    readonly disabled = input<boolean>(false);
    readonly clicked = output<void>();
}
