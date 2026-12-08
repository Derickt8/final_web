import { Component, Inject } from '@angular/core';
import {
    MAT_DIALOG_DATA,
    MatDialogClose,
} from '@angular/material/dialog';

@Component({
    selector: 'app-small-modal',
    standalone: true,
    imports: [
        MatDialogClose,
    ],
    templateUrl: './small-modal.component.html',
    styleUrl: './small-modal.component.scss',
})
export class SmallModalComponent {
    constructor(@Inject(MAT_DIALOG_DATA) public data: any) {}
}
