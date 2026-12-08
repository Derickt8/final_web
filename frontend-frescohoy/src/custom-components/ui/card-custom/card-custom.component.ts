import {NgClass} from '@angular/common';
import {
    Component,
    Input
} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {CardVariant} from "@/app/core/utils/index.type";
@Component({
    selector: 'app-card-custom',
    standalone: true,
    imports: [
        NgClass,
        MatIconModule
    ],
    templateUrl: './card-custom.component.html',
    styleUrl: './card-custom.component.scss'
})
export class CardCustomComponent {
    @Input()
    title = '';
    @Input()
    value: string | number = '';
    @Input()
    subtext = '';
    @Input()
    svgIcon = '';
    @Input()
    iconClass = 'text-gray-500';
    @Input()
    iconBgClass = 'bg-gray-50 dark:bg-zinc-800/40';
    @Input()
    variant: CardVariant = 'default';
    @Input()
    subtextClass = '';
}