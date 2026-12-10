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
import type { Product } from '@/app/core/services/products.service';
import type { Unit } from '@/app/core/services/units.service';
import type {
    CreateProductDialogData,
    EditProductDialogData,
} from '@/app/domains/products/utils/product-form.helper';
import { CategoriesService } from '@/app/core/services/categories.service';
import { ProductsService } from '@/app/core/services/products.service';
import { UnitsService } from '@/app/core/services/units.service';
import { CreateProductComponent } from '@/app/domains/products/features/create-product/create-product';
import { EditProductComponent } from '@/app/domains/products/features/edit-product/edit-product';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-products',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './list-products.html',
    styleUrl: './list-products.css',
})
export default class ListProductsComponent implements OnInit {
    private readonly _productsService = inject(ProductsService);
    private readonly _categoriesService = inject(CategoriesService);
    private readonly _unitsService = inject(UnitsService);
    private readonly _dialog = inject(MatDialog);
    protected readonly items = signal<Product[]>([]);
    protected readonly categories = signal<Category[]>([]);
    protected readonly units = signal<Unit[]>([]);
    protected readonly loading = signal(false);
    protected readonly search = signal('');
    protected readonly filtered = computed(() => {
        const term = this.search().trim().toLowerCase();
        if (!term) {
            return this.items();
        }
        return this.items().filter(
            (p) =>
                p.name.toLowerCase().includes(term) ||
                p.category.name.toLowerCase().includes(term) ||
                p.unit.name.toLowerCase().includes(term),
        );
    });

    ngOnInit(): void {
        void this.load();
    }

    protected formatPrice(price: string): string {
        const parsed = Number(price);
        return Number.isFinite(parsed) ? parsed.toFixed(2) : price;
    }

    protected async load(): Promise<void> {
        this.loading.set(true);
        try {
            const [products, categories, units] = await Promise.all([
                firstValueFrom(this._productsService.getAll()),
                firstValueFrom(this._categoriesService.getAll()),
                firstValueFrom(this._unitsService.getAll()),
            ]);
            this.items.set(products);
            this.categories.set(categories);
            this.units.set(units);
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.loading.set(false);
        }
    }

    protected openCreate(): void {
        const data: CreateProductDialogData = {
            categories: this.categories(),
            units: this.units(),
        };
        const ref = this._dialog.open(CreateProductComponent, {
            width: '560px',
            maxWidth: '95vw',
            data,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Producto creado.');
                void this.load();
            }
        });
    }

    protected openEdit(product: Product): void {
        const data: EditProductDialogData = {
            product,
            categories: this.categories(),
            units: this.units(),
        };
        const ref = this._dialog.open(EditProductComponent, {
            width: '560px',
            maxWidth: '95vw',
            data,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Producto actualizado.');
                void this.load();
            }
        });
    }

    protected async toggleStatus(item: Product): Promise<void> {
        try {
            await firstValueFrom(
                this._productsService.changeStatus(item.id, !item.isActive),
            );
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected async remove(item: Product): Promise<void> {
        const ok = await SwalAlertService.confirm(
            'Eliminar producto',
            `¿Deseas eliminar "${item.name}"?`,
            'Sí, eliminar',
        );
        if (!ok) {
            return;
        }
        try {
            await firstValueFrom(this._productsService.remove(item.id));
            void SwalAlertService.showSuccess('Producto eliminado.');
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }
}
