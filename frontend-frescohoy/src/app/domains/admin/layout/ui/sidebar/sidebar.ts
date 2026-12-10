import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Navigation } from '@/app/domains/admin/layout/ui/navigation/navigation';
import { UserMenuComponent } from '@/app/domains/admin/layout/ui/user/user';

@Component({
    selector: 'admin-sidebar',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Navigation, UserMenuComponent],
    host: {
        class: 'flex w-full flex-auto flex-col',
    },
    templateUrl: './sidebar.html',
    styleUrl: './sidebar.css',
})
export class AdminSidebar {}
