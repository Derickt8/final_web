import { Component } from '@angular/core';
import { Navigation } from '@/app/domains/admin/layout/ui/navigation';
import { UserMenuComponent } from '@/app/domains/admin/layout/ui/user';

@Component({
    selector: 'admin-sidebar',
    standalone: true,
    imports: [
        Navigation,
        UserMenuComponent,
    ],
    host: {
        class: 'flex w-full flex-auto flex-col',
    },
    template: `
        <div class="relative flex items-center gap-x-2.5 pt-5 pr-4 pb-0 pl-6">
            <img
                src="/images/logo/frescohoy-logo.svg"
                class="size-9 rounded-xl"
                alt="FrescoHoy"
            />
            <div class="flex flex-col">
                <div class="text-on-surface text-lg leading-none font-bold tracking-wider text-emerald-600 dark:text-emerald-400">
                    FRESCOHOY
                </div>
                <div class="font-mono text-2xs leading-3 font-medium tracking-tighter text-gray-500 dark:text-gray-400">
                    CALIDAD DEL DÍA
                </div>
            </div>
        </div>
        <navigation class="mt-8 mb-4 flex-auto" />
        <div class="flex-auto"></div>
        <div class="p-2">
            <user />
        </div>
    `,
})
export class AdminSidebar {}
