import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
} from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatPseudoCheckbox } from '@angular/material/core';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { type Scheme, Theming } from '@/app/core/theming';

@Component({
    selector: 'scheme-switcher',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatIcon,
        MatIconButton,
        MatMenu,
        MatMenuItem,
        MatPseudoCheckbox,
        MatMenuTrigger,
    ],
    templateUrl: './scheme-switcher.html',
    styleUrl: './scheme-switcher.css',
})
export class SchemeSwitcher {
    private readonly _theming = inject(Theming);
    protected readonly scheme = computed(() => this._theming.scheme());
    protected readonly schemes: { label: string; value: Scheme }[] = [
        { label: 'Claro', value: 'light' },
        { label: 'Oscuro', value: 'dark' },
        { label: 'Sistema', value: 'system' },
    ];

    updateScheme(scheme: Scheme): void {
        this._theming.scheme.set(scheme);
    }
}
