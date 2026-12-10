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
import type { Unit } from '@/app/core/services/units.service';
import { UnitsService } from '@/app/core/services/units.service';
import { CreateUnitComponent } from '@/app/domains/units/features/create-unit/create-unit';
import { EditUnitComponent } from '@/app/domains/units/features/edit-unit/edit-unit';
import { ErrorUtils } from '@/utils/error.utils';
import { SwalAlertService } from '@/utils/notifications';

@Component({
    selector: 'app-list-units',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, MatButtonModule, MatIconModule],
    templateUrl: './list-units.html',
    styleUrl: './list-units.css',
})
export default class ListUnitsComponent implements OnInit {
    private readonly _service = inject(UnitsService);
    private readonly _dialog = inject(MatDialog);
    protected readonly items = signal<Unit[]>([]);
    protected readonly loading = signal(false);
    protected readonly search = signal('');
    protected readonly filtered = computed(() => {
        const term = this.search().trim().toLowerCase();
        if (!term) {
            return this.items();
        }
        return this.items().filter((u) => u.name.toLowerCase().includes(term));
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
        const ref = this._dialog.open(CreateUnitComponent, {
            width: '460px',
            maxWidth: '95vw',
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Unidad creada.');
                void this.load();
            }
        });
    }

    protected openEdit(unit: Unit): void {
        const ref = this._dialog.open(EditUnitComponent, {
            width: '460px',
            maxWidth: '95vw',
            data: unit,
        });
        ref.afterClosed().subscribe((saved) => {
            if (saved) {
                void SwalAlertService.showSuccess('Unidad actualizada.');
                void this.load();
            }
        });
    }

    protected async toggleStatus(item: Unit): Promise<void> {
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

    protected async remove(item: Unit): Promise<void> {
        const ok = await SwalAlertService.confirm(
            'Eliminar unidad',
            `¿Deseas eliminar "${item.name}"?`,
            'Sí, eliminar',
        );
        if (!ok) {
            return;
        }
        try {
            await firstValueFrom(this._service.remove(item.id));
            void SwalAlertService.showSuccess('Unidad eliminada.');
            void this.load();
        } catch (error) {
            void SwalAlertService.showError(
                ErrorUtils.getErrorMessage(error as HttpErrorResponse),
            );
        }
    }
}
