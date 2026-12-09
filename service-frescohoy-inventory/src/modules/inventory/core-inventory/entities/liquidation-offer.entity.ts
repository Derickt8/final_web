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
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import BigNumber from 'bignumber.js';
import { CompanyEntity } from '../../../auth/entities/company.entity';
import { InventoryLotEntity } from '../../inventory-lots/entities/inventory-lot.entity';

@Entity({
  name: 'liquidation_offer',
  schema: 'inventory',
})
@Index('inventory_idx_offer_company', ['idCompany'])
@Index('inventory_uq_offer_lot', ['idLot'], { unique: true })
@Index('inventory_idx_offer_active', ['isActive'])
@Check(
  'inventory_ck_offer_discount',
  `"discountPercentage" >= 5 AND "discountPercentage" <= 90`,
)
@Check('inventory_ck_offer_price', `"offerPrice" >= 0`)
@Check('inventory_ck_offer_units_at_risk', `"unitsAtRisk" >= 0`)
@Check(
  'inventory_ck_offer_pickup_window',
  `"pickupEndTime" > "pickupStartTime"`,
)
export class LiquidationOfferEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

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
    foreignKeyConstraintName: 'inventory_fk_offer_company',
  })
  company: CompanyEntity;

  @Column({ name: 'idLot', type: 'uuid', nullable: false })
  idLot: string;

  @OneToOne(() => InventoryLotEntity, (lot) => lot.liquidationOffer, {
    nullable: false,
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idLot',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_offer_lot',
  })
  lot: InventoryLotEntity;

  @Column({ name: 'discountPercentage', type: 'integer', nullable: false })
  discountPercentage: number;

  @Column({
    name: 'offerPrice',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: false,
  })
  offerPrice: string;

  @Column({ name: 'unitsAtRisk', type: 'integer', nullable: false })
  unitsAtRisk: number;

  @Column({ name: 'pickupStartTime', type: 'timestamp', nullable: false })
  pickupStartTime: Date;

  @Column({ name: 'pickupEndTime', type: 'timestamp', nullable: false })
  pickupEndTime: Date;

  @Column({
    name: 'isScheduleCustomized',
    type: 'boolean',
    nullable: false,
    default: false,
  })
  isScheduleCustomized: boolean;

  @Column({
    name: 'isActive',
    type: 'boolean',
    nullable: false,
    default: true,
  })
  isActive: boolean;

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
    this.discountPercentage = Math.trunc(Number(this.discountPercentage));
    this.unitsAtRisk = Math.trunc(Number(this.unitsAtRisk));
    this.offerPrice = new BigNumber(this.offerPrice)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toFixed(2);
  }
}
