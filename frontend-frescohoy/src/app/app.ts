import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SpinnerCustomComponent } from '@/custom-components/spinner-custom/spinner-custom.component';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterOutlet, SpinnerCustomComponent],
    host: {
        class: 'flex min-h-full w-full flex-auto flex-col',
    },
    templateUrl: './app.html',
    styleUrl: './app.css',
})
export class App {}
