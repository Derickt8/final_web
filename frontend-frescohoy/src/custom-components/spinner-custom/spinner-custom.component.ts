import { Component } from '@angular/core';
import {
    NgxSpinnerComponent,
    NgxSpinnerModule,
} from 'ngx-spinner';

@Component({
    selector: 'app-spinner-custom',
    standalone: true,
    imports: [
        NgxSpinnerComponent,
        NgxSpinnerModule,
    ],
    templateUrl: './spinner-custom.component.html',
    styleUrl: './spinner-custom.component.scss',
})
export class SpinnerCustomComponent {}