import {
  BeforeInsert,
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import BigNumber from 'bignumber.js';
import type { MovementType } from '../../../../common/types/inventory.types';
import { CompanyEntity } from '../../../auth/entities/company.entity';
import { InventoryLotEntity } from '../../inventory-lots/entities/inventory-lot.entity';
import { UserEntity } from '../../../auth/entities/user.entity';

@Entity({
  name: 'inventory_movement',
  schema: 'inventory',
})
@Index('inventory_idx_movement_operation', ['operationId'])
@Index('inventory_idx_movement_company', ['idCompany'])
@Index('inventory_idx_movement_lot', ['idLot'])
@Index('inventory_idx_movement_user', ['idUser'])
@Index('inventory_idx_movement_type', ['movementType'])
@Index('inventory_idx_movement_date', ['movementDate'])
@Check(
  'inventory_ck_movement_type',
  `"movementType" IN ('ENTRY', 'FEFO_SALE', 'RESCUE_SALE', 'EXPIRED_LOSS')`,
)
@Check('inventory_ck_movement_qty', `"quantity" > 0`)
@Check('inventory_ck_movement_before', `"stockQuantityBefore" >= 0`)
@Check('inventory_ck_movement_after', `"stockQuantityAfter" >= 0`)
@Check('inventory_ck_movement_price', `"appliedUnitPrice" >= 0`)
export class InventoryMovementEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'operationId', type: 'uuid', nullable: false })
  operationId: string;

  @Column({ name: 'idCompany', type: 'uuid', nullable: false })
  idCompany: string;

  @ManyToOne(() => CompanyEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idCompany',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_movement_company',
  })
  company: CompanyEntity;

  @Column({ name: 'idLot', type: 'uuid', nullable: false })
  idLot: string;

  @ManyToOne(() => InventoryLotEntity, (lot) => lot.movements, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idLot',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_movement_lot',
  })
  lot: InventoryLotEntity;

  @Column({ name: 'idUser', type: 'uuid', nullable: false })
  idUser: string;

  @ManyToOne(() => UserEntity, (user) => user.movements, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idUser',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_movement_user',
  })
  user: UserEntity;

  @Column({
    name: 'movementType',
    type: 'varchar',
    length: 20,
    nullable: false,
  })
  movementType: MovementType;

  @Column({ name: 'quantity', type: 'integer', nullable: false })
  quantity: number;

  @Column({ name: 'stockQuantityBefore', type: 'integer', nullable: false })
  stockQuantityBefore: number;

  @Column({ name: 'stockQuantityAfter', type: 'integer', nullable: false })
  stockQuantityAfter: number;

  @Column({
    name: 'appliedUnitPrice',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: false,
  })
  appliedUnitPrice: string;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes: string | null;

  @Column({
    name: 'movementDate',
    type: 'timestamp',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP',
  })
  movementDate: Date;

  @CreateDateColumn({
    name: 'createdAt',
    type: 'timestamp',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt: Date;

  @BeforeInsert()
  normalizeData(): void {
    this.movementType = this.movementType?.trim().toUpperCase() as MovementType;
    this.quantity = Math.trunc(Number(this.quantity));
    this.stockQuantityBefore = Math.trunc(Number(this.stockQuantityBefore));
    this.stockQuantityAfter = Math.trunc(Number(this.stockQuantityAfter));
    this.appliedUnitPrice = new BigNumber(this.appliedUnitPrice)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toFixed(2);
    this.notes = this.notes?.trim() || null;
  }
}
