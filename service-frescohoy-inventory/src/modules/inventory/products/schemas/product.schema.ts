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
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import BigNumber from 'bignumber.js';
import { CategorySchema } from '../../categories/schemas/category.schema';
import { CompanySchema } from '../../../auth/schemas/company.schema';
import { InventoryLotSchema } from '../../inventory-lots/schemas/inventory-lot.schema';
import { ProductUnitSchema } from '../../product-units/schemas/product-unit.schema';

@Entity({
  name: 'product',
  schema: 'inventory',
})
@Index('inventory_idx_product_company', ['idCompany'])
@Index('inventory_idx_product_category', ['idCategory'])
@Index('inventory_uq_product_company_code', ['idCompany', 'code'], {
  unique: true,
})
@Index('inventory_idx_product_active', ['isActive'])
@Index('inventory_idx_product_perishable', ['isPerishable'])
@Check('inventory_ck_product_base_price', `"basePrice" > 0`)
@Check('inventory_ck_product_code_not_empty', `btrim("code") <> ''`)
@Check('inventory_ck_product_name_not_empty', `btrim("name") <> ''`)
@Check('inventory_ck_product_category_not_empty', `btrim("categoryName") <> ''`)
export class ProductSchema {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'idCompany', type: 'uuid', nullable: false })
  idCompany: string;

  @ManyToOne(() => CompanySchema, (company) => company.products, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idCompany',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_product_company',
  })
  company: CompanySchema;

  @Column({ name: 'idCategory', type: 'uuid', nullable: false })
  idCategory: string;

  @ManyToOne(() => CategorySchema, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idCategory',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_product_category',
  })
  category: CategorySchema;

  @Column({ name: 'code', type: 'varchar', length: 50, nullable: false })
  code: string;

  @Column({ name: 'name', type: 'varchar', length: 160, nullable: false })
  name: string;

  @Column({
    name: 'categoryName',
    type: 'varchar',
    length: 80,
    nullable: false,
  })
  categoryName: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({
    name: 'unitMeasure',
    type: 'varchar',
    length: 20,
    nullable: false,
    default: 'UND',
  })
  unitMeasure: string;

  @Column({
    name: 'basePrice',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: false,
  })
  basePrice: string;

  @Column({
    name: 'isPerishable',
    type: 'boolean',
    nullable: false,
    default: true,
  })
  isPerishable: boolean;

  @Column({
    name: 'isActive',
    type: 'boolean',
    nullable: false,
    default: true,
  })
  isActive: boolean;

  @OneToMany(() => InventoryLotSchema, (lot) => lot.product)
  lots: InventoryLotSchema[];

  @OneToMany(() => ProductUnitSchema, (productUnit) => productUnit.product)
  productUnits: ProductUnitSchema[];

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
    this.name = this.name?.trim();
    this.categoryName = this.categoryName?.trim();
    this.description = this.description?.trim() || null;
    this.unitMeasure = this.unitMeasure?.trim().toUpperCase() || 'UND';
    this.isPerishable = this.isPerishable ?? true;
    this.basePrice = new BigNumber(this.basePrice)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toFixed(2);
  }
}
