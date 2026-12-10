import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { FormControl } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

@Component({
    selector: 'app-search-custom',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ReactiveFormsModule, MatIconModule],
    templateUrl: './search-custom.component.html',
})
export class SearchCustomComponent {
    readonly searchValue = input.required<FormControl<string>>();
    readonly placeholder = input<string>('Buscar...');
    readonly inputId = input<string>('searchCustomInput');
    readonly ariaLabel = input<string>('Buscar');

    protected clearSearch(): void {
        this.searchValue().setValue('');
    }
}
