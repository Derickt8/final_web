import { Component, Input } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

@Component({
    selector: 'app-search-custom',
    standalone: true,
    imports: [
        MatButtonModule,
        MatIconModule,
        MatButtonToggleModule,
        MatSelectModule,
        FormsModule,
        ReactiveFormsModule,
        MatInputModule,
    ],
    templateUrl: './search-custom.component.html',
    styleUrl: './search-custom.component.css',
})
export class SearchCustomComponent {
    @Input({required: true})
    searchValue!: FormControl<string>;
    @Input()
    placeholder = '';
    @Input()
    label = '';
}
