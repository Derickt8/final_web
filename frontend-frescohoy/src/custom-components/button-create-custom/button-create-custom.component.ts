import {Component, Input} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {ButtonCustomType} from "@/app/core/utils/button-custom.type";

@Component({
    selector: 'app-button-create-custom',
    standalone: true,
    imports: [
        MatIconModule,
        MatButtonModule
    ],
    templateUrl: './button-create-custom.component.html',
    styleUrl: './button-create-custom.component.scss'
})
export class ButtonCreateCustomComponent {
    @Input({required: true})
    data!: ButtonCustomType;
}