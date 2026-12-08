import {NgClass} from '@angular/common';
import {Component, Input} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {ButtonCustomType} from "@/app/core/utils/button-custom.type";
import {SpinnerCustomComponent} from "@/custom-components/spinner-custom/spinner-custom.component";

@Component({
    selector: 'app-custom-button',
    standalone: true,
    imports: [
        MatIconModule,
        MatButtonModule,
        SpinnerCustomComponent,
        NgClass
    ],
    templateUrl: './custom-button.component.html',
    styleUrl: './custom-button.component.scss'
})
export class CustomButtonComponent {
    @Input({required: true})
    data!: ButtonCustomType;

    @Input()
    isLoading = false;

    @Input()
    disabled = false;

    @Input()
    type: 'button' | 'submit' = 'button';

    @Input()
    formId?: string;
}