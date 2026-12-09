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
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CompanyEntity } from '../../../auth/entities/company.entity';
import { ProductEntity } from '../../products/entities/product.entity';
import { UnitEntity } from '../../../administration/unit/entities/unit.entity';

@Entity({
  name: 'product_unit',
  schema: 'inventory',
})
@Index('inventory_idx_product_unit_company', ['idCompany'])
@Index('inventory_idx_product_unit_product', ['idProduct'])
@Index('inventory_idx_product_unit_unit', ['idUnit'])
@Index('inventory_idx_product_unit_company_product', ['idCompany', 'idProduct'])
@Index('inventory_uq_product_unit_company_code', ['idCompany', 'code'], {
  unique: true,
})
@Index(
  'inventory_uq_product_unit_config',
  ['idCompany', 'idProduct', 'idUnit', 'conversionFactor'],
  { unique: true },
)
@Index('inventory_uq_product_unit_base', ['idCompany', 'idProduct'], {
  unique: true,
  where: `"isBaseUnit" = true AND "isActive" = true`,
})
@Index('inventory_idx_product_unit_active', ['isActive'])
@Check('inventory_ck_product_unit_factor', `"conversionFactor" >= 1`)
@Check(
  'inventory_ck_product_unit_base_factor',
  `"isBaseUnit" = false OR "conversionFactor" = 1`,
)
@Check('inventory_ck_product_unit_code_not_empty', `btrim("code") <> ''`)
@Check('inventory_ck_product_unit_name_not_empty', `btrim("name") <> ''`)
export class ProductUnitEntity {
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
    foreignKeyConstraintName: 'inventory_fk_product_unit_company',
  })
  company: CompanyEntity;

  @Column({ name: 'idProduct', type: 'uuid', nullable: false })
  idProduct: string;

  @ManyToOne(() => ProductEntity, (product) => product.productUnits, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idProduct',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_product_unit_product',
  })
  product: ProductEntity;

  @Column({ name: 'idUnit', type: 'uuid', nullable: false })
  idUnit: string;

  @ManyToOne(() => UnitEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idUnit',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_product_unit_unit',
  })
  unit: UnitEntity;

  @Column({ name: 'code', type: 'varchar', length: 50, nullable: false })
  code: string;

  @Column({ name: 'name', type: 'varchar', length: 150, nullable: false })
  name: string;

  @Column({
    name: 'conversionFactor',
    type: 'integer',
    nullable: false,
    default: 1,
  })
  conversionFactor: number;

  @Column({
    name: 'isBaseUnit',
    type: 'boolean',
    nullable: false,
    default: false,
  })
  isBaseUnit: boolean;

  @Column({
    name: 'isPurchaseUnit',
    type: 'boolean',
    nullable: false,
    default: true,
  })
  isPurchaseUnit: boolean;

  @Column({
    name: 'isSaleUnit',
    type: 'boolean',
    nullable: false,
    default: true,
  })
  isSaleUnit: boolean;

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
    this.code = this.code?.trim().toUpperCase();
    this.name = this.name?.trim().replace(/\s+/g, ' ');
    const factor = Math.trunc(Number(this.conversionFactor ?? 1));
    this.isBaseUnit = Boolean(this.isBaseUnit);
    this.conversionFactor = this.isBaseUnit
      ? 1
      : Number.isFinite(factor) && factor >= 1
        ? factor
        : 1;
    this.isPurchaseUnit = this.isPurchaseUnit ?? true;
    this.isSaleUnit = this.isSaleUnit ?? true;
    this.isActive = this.isActive ?? true;
  }
}
