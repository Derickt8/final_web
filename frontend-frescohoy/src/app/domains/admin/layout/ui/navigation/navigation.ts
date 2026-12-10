import { Tree, TreeItem, TreeItemGroup } from '@angular/aria/tree';
import { CdkMonitorFocus } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIcon } from '@angular/material/icon';
import type { IsActiveMatchOptions } from '@angular/router';
import {
    isActive,
    NavigationEnd,
    Router,
    RouterLink,
    RouterLinkActive,
} from '@angular/router';
import { filter, take } from 'rxjs';
import type { UserRole } from '@/app/core/auth/auth.types';
import type { NavigationItem } from '@/app/domains/admin/layout/data/navigation';
import { SessionService } from '@/app/core/auth/session.service';
import { NAVIGATION } from '@/app/domains/admin/layout/data/navigation';

@Component({
    selector: 'navigation',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatIcon,
        NgTemplateOutlet,
        RouterLinkActive,
        Tree,
        TreeItem,
        TreeItemGroup,
        RouterLink,
        CdkMonitorFocus,
    ],
    templateUrl: './navigation.html',
    styleUrl: './navigation.css',
})
export class Navigation {
    private readonly _router = inject(Router);
    private readonly _sessionService = inject(SessionService);
    protected readonly navigationEnd = toSignal(
        this._router.events.pipe(
            filter((event) => event instanceof NavigationEnd),
            take(1),
        ),
    );
    protected readonly navigation = computed<NavigationItem[]>(() => {
        this.navigationEnd();
        const currentRole = this._sessionService.user?.role ?? 'CUSTOMER';
        const filtered = this.filterNavigationByRole(NAVIGATION, currentRole);
        return this.expandActiveRoute(filtered);
    });

    private filterNavigationByRole(
        items: NavigationItem[],
        role: UserRole,
    ): NavigationItem[] {
        const result: NavigationItem[] = [];
        for (const item of items) {
            if (item.roles && !item.roles.includes(role)) {
                continue;
            }
            if (item.children?.length) {
                const filteredChildren = this.filterNavigationByRole(
                    item.children,
                    role,
                );
                if (filteredChildren.length === 0) {
                    continue;
                }
                result.push({ ...item, children: filteredChildren });
                continue;
            }
            result.push({ ...item });
        }
        return result;
    }

    expandActiveRoute(items: NavigationItem[]): NavigationItem[] {
        for (const item of items) {
            if (item.children?.length) {
                item.children = this.expandActiveRoute(item.children);

                if (item.children.some((child) => child.expanded)) {
                    item.expanded = true;
                }
            }

            if (
                item.route &&
                isActive(
                    item.route,
                    this._router,
                    this.isActiveOption(item.activeOptions ?? { exact: true }),
                )()
            ) {
                item.expanded = true;
            }
        }
        return items;
    }

    isActiveOption(
        options: { exact: boolean } | IsActiveMatchOptions,
    ): IsActiveMatchOptions {
        if ('exact' in options) {
            return options.exact
                ? {
                      paths: 'exact',
                      queryParams: 'exact',
                      fragment: 'ignored',
                      matrixParams: 'ignored',
                  }
                : {
                      paths: 'subset',
                      queryParams: 'subset',
                      fragment: 'ignored',
                      matrixParams: 'ignored',
                  };
        }

        return options;
    }
}
