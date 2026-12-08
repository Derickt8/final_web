import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SpinnerCustomComponent } from '@/custom-components/spinner-custom/spinner-custom.component';

@Component({
    selector: 'app-root',
    imports: [RouterOutlet, SpinnerCustomComponent],
    host: {
        class: 'flex min-h-full w-full flex-auto flex-col',
    },
    template: `<router-outlet /> <app-spinner-custom />`,
})
export class App {}
