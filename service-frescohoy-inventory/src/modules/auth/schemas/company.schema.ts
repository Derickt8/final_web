import {
  BeforeInsert,
  BeforeUpdate,
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { InventoryLotSchema } from '../../inventory/inventory-lots/schemas/inventory-lot.schema';
import { ProductSchema } from '../../inventory/products/schemas/product.schema';
import { UserSchema } from './user.schema';

@Entity({
  name: 'company',
  schema: 'inventory',
})
@Index('inventory_uq_company_code', ['code'], { unique: true })
@Index('inventory_uq_company_tax_id', ['taxId'], { unique: true })
@Index('inventory_idx_company_active', ['isActive'])
@Check('inventory_ck_company_code_not_empty', `btrim("code") <> ''`)
@Check('inventory_ck_company_trade_name_not_empty', `btrim("tradeName") <> ''`)
@Check(
  'inventory_ck_company_pickup_start_len',
  `char_length("defaultPickupStart") = 5`,
)
@Check(
  'inventory_ck_company_pickup_end_len',
  `char_length("defaultPickupEnd") = 5`,
)
export class CompanySchema {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'code', type: 'varchar', length: 30, nullable: false })
  code: string;

  @Column({ name: 'taxId', type: 'varchar', length: 20, nullable: false })
  taxId: string;

  @Column({ name: 'tradeName', type: 'varchar', length: 150, nullable: false })
  tradeName: string;

  @Column({ name: 'address', type: 'varchar', length: 255, nullable: false })
  address: string;

  @Column({
    name: 'defaultPickupStart',
    type: 'varchar',
    length: 5,
    nullable: false,
    default: '16:00',
  })
  defaultPickupStart: string;

  @Column({
    name: 'defaultPickupEnd',
    type: 'varchar',
    length: 5,
    nullable: false,
    default: '21:00',
  })
  defaultPickupEnd: string;

  @Column({
    name: 'isActive',
    type: 'boolean',
    nullable: false,
    default: true,
  })
  isActive: boolean;

  @OneToMany(() => UserSchema, (user) => user.company)
  users: UserSchema[];

  @OneToMany(() => ProductSchema, (product) => product.company)
  products: ProductSchema[];

  @OneToMany(() => InventoryLotSchema, (lot) => lot.company)
  lots: InventoryLotSchema[];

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
    this.code = this.code?.trim().toUpperCase();
    this.taxId = this.taxId?.trim();
    this.tradeName = this.tradeName?.trim();
    this.address = this.address?.trim();
    this.defaultPickupStart = this.defaultPickupStart?.trim() || '16:00';
    this.defaultPickupEnd = this.defaultPickupEnd?.trim() || '21:00';
  }
}
