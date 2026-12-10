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
import { CategoriesService } from '@/app/core/services/categories.service';
import { CreateCategoryComponent } from '@/app/domains/categories/features/create-category/create-category';
import { EditCategoryComponent } from '@/app/domains/categories/features/edit-category/edit-category';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-categories',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './list-categories.html',
    styleUrl: './list-categories.css',
})
export default class ListCategoriesComponent implements OnInit {
    private readonly _service = inject(CategoriesService);
    private readonly _dialog = inject(MatDialog);
    protected readonly items = signal<Category[]>([]);
    protected readonly loading = signal(false);
    protected readonly search = signal('');
    protected readonly filtered = computed(() => {
        const term = this.search().trim().toLowerCase();
        if (!term) {
            return this.items();
        }
        return this.items().filter((c) => c.name.toLowerCase().includes(term));
    });

    ngOnInit(): void {
        void this.load();
    }

    protected async load(): Promise<void> {
        this.loading.set(true);
        try {
            this.items.set(await firstValueFrom(this._service.getAll()));
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        } finally {
            this.loading.set(false);
        }
    }

    protected openCreate(): void {
        const ref = this._dialog.open(CreateCategoryComponent, {
            width: '460px',
            maxWidth: '95vw',
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Categoría creada.');
                void this.load();
            }
        });
    }

    protected openEdit(category: Category): void {
        const ref = this._dialog.open(EditCategoryComponent, {
            width: '460px',
            maxWidth: '95vw',
            data: category,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Categoría actualizada.');
                void this.load();
            }
        });
    }

    protected async toggleStatus(item: Category): Promise<void> {
        try {
            await firstValueFrom(
                this._service.changeStatus(item.id, !item.isActive),
            );
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }

    protected async remove(item: Category): Promise<void> {
        const ok = await SwalAlertService.confirm(
            'Eliminar categoría',
            `¿Deseas eliminar "${item.name}"?`,
            'Sí, eliminar',
        );
        if (!ok) {
            return;
        }
        try {
            await firstValueFrom(this._service.remove(item.id));
            void SwalAlertService.showSuccess('Categoría eliminada.');
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }
}
