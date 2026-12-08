import { Tree, TreeItem, TreeItemGroup } from '@angular/aria/tree';
import { CdkMonitorFocus } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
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
    template: `
        <div class="flex flex-col gap-y-4">
            @for (section of navigation(); track section.id) {
                <div class="flex flex-col px-4">
                    <div class="px-2.5 py-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                        {{ section.label }}

                        @if (section.description) {
                            <div class="text-xs font-medium text-neutral-400">
                                {{ section.description }}
                            </div>
                        }
                    </div>

                    <ul
                        ngTree
                        class="mt-1 flex flex-col gap-y-1"
                        [nav]="true"
                        #tree="ngTree"
                    >
                        <ng-template
                            [ngTemplateOutlet]="treeNodes"
                            [ngTemplateOutletContext]="{
                                nodes: section.children,
                                parent: tree,
                            }"
                        />
                    </ul>

                    <ng-template
                        let-nodes="nodes"
                        let-parent="parent"
                        #treeNodes
                    >
                        @for (node of nodes; track node.id) {
                            <a
                                cdkMonitorElementFocus
                                ngTreeItem
                                routerLinkActive="bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                class="navigation-item flex cursor-pointer items-center gap-x-2 rounded-lg px-2.5 py-2 select-none hover:bg-neutral-700/10 dark:hover:bg-neutral-300/10"
                                [parent]="parent"
                                [value]="node.id"
                                [label]="node.label"
                                [disabled]="node.disabled"
                                [selectable]="!node.children"
                                [(expanded)]="node.expanded"
                                [routerLink]="node.route"
                                [routerLinkActiveOptions]="
                                    node.activeOptions ?? { exact: true }
                                "
                                (click)="$event.preventDefault()"
                                #rla="routerLinkActive"
                                #treeItem="ngTreeItem"
                            >
                                @if (node.icon) {
                                    <mat-icon
                                        class="pointer-events-none size-4"
                                        [svgIcon]="node.icon"
                                    />
                                }

                                <div class="flex flex-auto flex-col font-medium">
                                    {{ node.label }}

                                    @if (node.description) {
                                        <div class="text-xs">
                                            {{ node.description }}
                                        </div>
                                    }
                                </div>

                                @if (node.badge) {
                                    <div
                                        class="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                                    >
                                        {{ node.badge }}
                                    </div>
                                }

                                @if (node.children && node.children.length > 0) {
                                    <mat-icon
                                        svgIcon="chevron-right"
                                        class="pointer-events-none size-4 transition-[rotate]"
                                        [class.rotate-90]="node.expanded"
                                    />
                                }
                            </a>

                            @if (node.children && node.children.length > 0) {
                                <ul
                                    class="flex flex-col gap-y-1 [&_ul>.navigation-item]:pl-14.5 [&>.navigation-item]:pl-8.5"
                                    [class.hidden]="!node.expanded"
                                    [class.mt-1]="node.expanded"
                                    role="group"
                                >
                                    <ng-template
                                        ngTreeItemGroup
                                        [ownedBy]="treeItem"
                                        #group="ngTreeItemGroup"
                                    >
                                        <ng-template
                                            [ngTemplateOutlet]="treeNodes"
                                            [ngTemplateOutletContext]="{
                                                nodes: node.children,
                                                parent: group,
                                            }"
                                        />
                                    </ng-template>
                                </ul>
                            }
                        }
                    </ng-template>
                </div>
            }
        </div>
    `,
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
        const currentRole =
            this._sessionService.session()?.role?.name ?? 'CUSTOMER';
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
