import {
  BeforeInsert,
  BeforeUpdate,
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import BigNumber from 'bignumber.js';
import { CompanyEntity } from '../../../auth/entities/company.entity';
import { InventoryMovementEntity } from '../../inventory-movements/entities/inventory-movement.entity';
import { LiquidationOfferEntity } from '../../core-inventory/entities/liquidation-offer.entity';
import { ProductEntity } from '../../products/entities/product.entity';

@Entity({
  name: 'inventory_lot',
  schema: 'inventory',
})
@Index('inventory_idx_lot_company', ['idCompany'])
@Index('inventory_idx_lot_company_expiration', ['idCompany', 'expirationDate'])
@Index('inventory_idx_lot_company_product', ['idCompany', 'idProduct'])
@Index('inventory_idx_lot_blocked', ['isBlocked'])
@Index('inventory_uq_lot_company_code', ['idCompany', 'lotCode'], {
  unique: true,
})
@Check('inventory_ck_lot_initial_qty', `"initialQuantity" > 0`)
@Check(
  'inventory_ck_lot_current_stock',
  `"currentStock" >= 0 AND "currentStock" <= "initialQuantity"`,
)
@Check('inventory_ck_lot_unit_cost', `"unitCost" >= 0`)
@Check('inventory_ck_lot_base_price', `"basePrice" > 0`)
@Check(
  'inventory_ck_lot_dates',
  `"expirationDate" IS NULL OR "expirationDate" > "entryDate"`,
)
@Check('inventory_ck_lot_code_not_empty', `btrim("lotCode") <> ''`)
@Check('inventory_ck_lot_supplier_not_empty', `btrim("supplierName") <> ''`)
export class InventoryLotEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'idCompany', type: 'uuid', nullable: false })
  idCompany: string;

  @ManyToOne(() => CompanyEntity, (company) => company.lots, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idCompany',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_lot_company',
  })
  company: CompanyEntity;

  @Column({ name: 'idProduct', type: 'uuid', nullable: false })
  idProduct: string;

  @ManyToOne(() => ProductEntity, (product) => product.lots, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idProduct',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_lot_product',
  })
  product: ProductEntity;

  @Column({
    name: 'supplierName',
    type: 'varchar',
    length: 150,
    nullable: false,
  })
  supplierName: string;

  @Column({ name: 'lotCode', type: 'varchar', length: 60, nullable: false })
  lotCode: string;

  @Column({ name: 'initialQuantity', type: 'integer', nullable: false })
  initialQuantity: number;

  @Column({ name: 'currentStock', type: 'integer', nullable: false })
  currentStock: number;

  @Column({
    name: 'unitCost',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: false,
  })
  unitCost: string;

  @Column({
    name: 'basePrice',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: false,
  })
  basePrice: string;

  @Column({ name: 'entryDate', type: 'date', nullable: false })
  entryDate: string;

  @Column({ name: 'expirationDate', type: 'date', nullable: true })
  expirationDate: string | null;

  @Column({
    name: 'isBlocked',
    type: 'boolean',
    nullable: false,
    default: false,
  })
  isBlocked: boolean;

  @OneToMany(() => InventoryMovementEntity, (movement) => movement.lot)
  movements: InventoryMovementEntity[];

  @OneToOne(() => LiquidationOfferEntity, (offer) => offer.lot)
  liquidationOffer: LiquidationOfferEntity | null;

  @CreateDateColumn({
    name: 'createdAt',
    type: 'timestamp',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt: Date;

  @UpdateDateColumn({
    name: 'updatedAt',
    type: 'timestamp',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  normalizeData(): void {
    this.lotCode = this.lotCode?.trim().toUpperCase();
    this.supplierName = this.supplierName?.trim();
    this.initialQuantity = Math.trunc(Number(this.initialQuantity));
    this.currentStock = Math.trunc(Number(this.currentStock));
    this.unitCost = new BigNumber(this.unitCost)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toFixed(2);
    this.basePrice = new BigNumber(this.basePrice)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toFixed(2);
  }
}
