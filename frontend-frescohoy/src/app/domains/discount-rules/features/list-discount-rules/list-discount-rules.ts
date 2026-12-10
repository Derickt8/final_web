import type { HttpErrorResponse } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import type { Category } from '@/app/core/services/categories.service';
import type { DiscountRule } from '@/app/core/services/discount-rules.service';
import type { PaymentMethod } from '@/app/core/services/payment-methods.service';
import type { Unit } from '@/app/core/services/units.service';
import type {
    CreateDiscountRuleDialogData,
    EditDiscountRuleDialogData,
} from '@/app/domains/discount-rules/utils/discount-rule-form.helper';
import { CategoriesService } from '@/app/core/services/categories.service';
import { DiscountRulesService } from '@/app/core/services/discount-rules.service';
import { PaymentMethodsService } from '@/app/core/services/payment-methods.service';
import { UnitsService } from '@/app/core/services/units.service';
import { CreateDiscountRuleComponent } from '@/app/domains/discount-rules/features/create-discount-rule/create-discount-rule';
import { EditDiscountRuleComponent } from '@/app/domains/discount-rules/features/edit-discount-rule/edit-discount-rule';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-discount-rules',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './list-discount-rules.html',
    styleUrl: './list-discount-rules.css',
})
export default class ListDiscountRulesComponent implements OnInit {
    private readonly _rulesService = inject(DiscountRulesService);
    private readonly _categoriesService = inject(CategoriesService);
    private readonly _unitsService = inject(UnitsService);
    private readonly _paymentMethodsService = inject(PaymentMethodsService);
    private readonly _dialog = inject(MatDialog);
    protected readonly items = signal<DiscountRule[]>([]);
    protected readonly categories = signal<Category[]>([]);
    protected readonly units = signal<Unit[]>([]);
    protected readonly paymentMethods = signal<PaymentMethod[]>([]);
    protected readonly loading = signal(false);
    protected readonly search = signal('');
    protected readonly filtered = computed(() => {
        const term = this.search().trim().toLowerCase();
        if (!term) {
            return this.items();
        }
        return this.items().filter(
            (r) =>
                r.name.toLowerCase().includes(term) ||
                (r.category?.name.toLowerCase().includes(term) ?? false) ||
                (r.unit?.name.toLowerCase().includes(term) ?? false) ||
                (r.paymentMethod?.name.toLowerCase().includes(term) ?? false),
        );
    });

    ngOnInit(): void {
        void this.load();
    }

    protected formatConditions(rule: DiscountRule): string[] {
        const list: string[] = [];
        if (rule.category) {
            list.push(`Categoría: ${rule.category.name}`);
        }
        if (rule.unit) {
            list.push(`Unidad: ${rule.unit.name}`);
        }
        if (rule.paymentMethod) {
            list.push(`Pago: ${rule.paymentMethod.name}`);
        }
        if (rule.minQuantity !== null) {
            list.push(`Mín. cant: ${rule.minQuantity}`);
        }
        if (rule.maxDaysToExpire !== null) {
            list.push(`Caduca <= ${rule.maxDaysToExpire}d`);
        }
        if (list.length === 0) {
            list.push('Aplica a todos los productos');
        }
        return list;
    }

    protected async load(): Promise<void> {
        this.loading.set(true);
        try {
            const [rules, categories, units, paymentMethods] =
                await Promise.all([
                    firstValueFrom(this._rulesService.getAll()),
                    firstValueFrom(this._categoriesService.getAll()),
                    firstValueFrom(this._unitsService.getAll()),
                    firstValueFrom(this._paymentMethodsService.getAll()),
                ]);
            this.items.set(rules);
            this.categories.set(categories);
            this.units.set(units);
            this.paymentMethods.set(paymentMethods);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.loading.set(false);
        }
    }

    protected openCreate(): void {
        const data: CreateDiscountRuleDialogData = {
            categories: this.categories(),
            units: this.units(),
            paymentMethods: this.paymentMethods(),
        };
        const ref = this._dialog.open(CreateDiscountRuleComponent, {
            width: '620px',
            maxWidth: '95vw',
            data,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Regla creada.');
                void this.load();
            }
        });
    }

    protected openEdit(rule: DiscountRule): void {
        const data: EditDiscountRuleDialogData = {
            rule,
            categories: this.categories(),
            units: this.units(),
            paymentMethods: this.paymentMethods(),
        };
        const ref = this._dialog.open(EditDiscountRuleComponent, {
            width: '620px',
            maxWidth: '95vw',
            data,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Regla actualizada.');
                void this.load();
            }
        });
    }

    protected async toggleStatus(item: DiscountRule): Promise<void> {
        try {
            await firstValueFrom(
                this._rulesService.changeStatus(item.id, !item.isActive),
            );
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected async remove(item: DiscountRule): Promise<void> {
        const ok = await SwalAlertService.confirm(
            'Eliminar regla',
            `¿Deseas eliminar "${item.name}"?`,
            'Sí, eliminar',
        );
        if (!ok) {
            return;
        }
        try {
            await firstValueFrom(this._rulesService.remove(item.id));
            void SwalAlertService.showSuccess('Regla eliminada.');
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }
}
