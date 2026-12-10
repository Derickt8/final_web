import { CommonModule } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
    MatSidenav,
    MatSidenavContainer,
    MatSidenavContent,
} from '@angular/material/sidenav';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Media } from '@/app/core/media';
import { SchemeSwitcher } from '@/app/domains/admin/layout/ui/scheme-switcher/scheme-switcher';
import { AdminSidebar } from '@/app/domains/admin/layout/ui/sidebar/sidebar';

@Component({
    selector: 'admin-layout',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        MatIconModule,
        MatButtonModule,
        RouterLink,
        RouterOutlet,
        MatSidenavContainer,
        MatSidenav,
        MatSidenavContent,
        AdminSidebar,
        SchemeSwitcher,
    ],
    templateUrl: './layout.html',
    styleUrl: './layout.css',
})
export class AdminLayout {
    private readonly _media = inject(Media);
    protected readonly isMobile = computed(() =>
        this._media.match('(max-width: 1023px)')(),
    );
    protected readonly isSidebarOpen = signal(true);

    protected toggleSidebar(): void {
        this.isSidebarOpen.update((value) => !value);
    }
}
