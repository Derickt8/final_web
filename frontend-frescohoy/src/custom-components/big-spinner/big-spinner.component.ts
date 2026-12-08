import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-big-spinner',
    standalone: true,
    imports: [],
    templateUrl: './big-spinner.component.html',
    styleUrl: './big-spinner.component.scss'
})
export class BigSpinnerComponent {
    @Input() text: string = 'Cargando...';
}
