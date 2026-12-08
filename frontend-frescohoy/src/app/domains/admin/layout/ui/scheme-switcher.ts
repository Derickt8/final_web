import { Component, computed, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatPseudoCheckbox } from '@angular/material/core';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { type Scheme, Theming } from '@/app/core/theming';

@Component({
    selector: 'scheme-switcher',
    imports: [
        MatIcon,
        MatIconButton,
        MatMenu,
        MatMenuItem,
        MatPseudoCheckbox,
        MatMenuTrigger,
    ],
    template: `
        <button
            matIconButton
            [matMenuTriggerFor]="schemeMenu"
            aria-label="Cambiar tema de apariencia"
        >
            <mat-icon svgIcon="sun-moon" />
        </button>
        <mat-menu #schemeMenu>
            @for (item of schemes; track item.value) {
                <button
                    mat-menu-item
                    (click)="updateScheme(item.value)"
                >
                    <span class="flex items-center gap-x-1">
                        <span class="flex-auto">{{ item.label }}</span>
                        <mat-pseudo-checkbox
                            appearance="minimal"
                            [state]="scheme() === item.value ? 'checked' : 'unchecked'"
                        />
                    </span>
                </button>
            }
        </mat-menu>
    `,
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
