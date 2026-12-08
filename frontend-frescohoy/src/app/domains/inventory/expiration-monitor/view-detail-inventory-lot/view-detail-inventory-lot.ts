import type { Observable } from 'rxjs';
import { DatePipe, DecimalPipe, NgClass } from '@angular/common';
import type { OnInit } from '@angular/core';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import type { InventoryLot } from '@/app/core/inventory/inventory-lot-service/inventory-lot.types';
import type { InventoryMovement } from '@/app/core/inventory/inventory-movement-service/inventory-movement.types';
import { InventoryMovementService } from '@/app/core/inventory/inventory-movement-service/inventory-movement.service';

@Component({
    selector: 'app-view-detail-inventory-lot',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DatePipe,
        DecimalPipe,
        NgClass,
        MatButtonModule,
        MatIconModule,
    ],
    templateUrl: './view-detail-inventory-lot.html',
})
export class ViewDetailInventoryLotComponent implements OnInit {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _dialogRef = inject(
        MatDialogRef<ViewDetailInventoryLotComponent>,
        { optional: true },
    );
    private readonly _inventoryMovementService = inject(
        InventoryMovementService,
    );
    protected readonly lotDetailData = inject<InventoryLot>(MAT_DIALOG_DATA);

    protected readonly isLoadingLotMovements = signal(false);
    protected readonly lotMovementsList = signal<InventoryMovement[]>([]);

    ngOnInit(): void {
        this.loadLotMovements();
    }

    protected getMovementBadgeClass(movementType: string): string {
        switch (movementType) {
            case 'ENTRY':
                return 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300';
            case 'FEFO_SALE':
                return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300';
            case 'RESCUE_SALE':
                return 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300';
            case 'EXPIRED_LOSS':
                return 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300';
            default:
                return 'bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-gray-300';
        }
    }

    protected closeLotDetailModal(): void {
        this._dialogRef?.close();
    }

    private loadLotMovements(): void {
        if (!this.lotDetailData.id) {
            return;
        }
        this.isLoadingLotMovements.set(true);
        this.loadLotMovements$(this.lotDetailData.id)
            .pipe(
                finalize(() => {
                    this.isLoadingLotMovements.set(false);
                }),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe({
                next: (movements) => {
                    this.lotMovementsList.set(movements);
                },
            });
    }

    private loadLotMovements$(idLot: string): Observable<InventoryMovement[]> {
        return this._inventoryMovementService.findByLot(idLot);
    }
}
