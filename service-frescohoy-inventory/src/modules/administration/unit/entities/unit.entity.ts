import {
  BeforeInsert,
  BeforeUpdate,
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({
  name: 'unit',
  schema: 'inventory',
})
@Index('inventory_uq_unit_code', ['code'], { unique: true })
@Index('inventory_uq_unit_symbol', ['symbol'], { unique: true })
@Index('inventory_idx_unit_active', ['isActive'])
@Check('inventory_ck_unit_code_not_empty', `btrim("code") <> ''`)
@Check('inventory_ck_unit_name_not_empty', `btrim("name") <> ''`)
@Check('inventory_ck_unit_symbol_not_empty', `btrim("symbol") <> ''`)
export class UnitEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'code', type: 'varchar', length: 30, nullable: false })
  code: string;

  @Column({ name: 'name', type: 'varchar', length: 100, nullable: false })
  name: string;

  @Column({ name: 'symbol', type: 'varchar', length: 20, nullable: false })
  symbol: string;

  @Column({
    name: 'allowsDecimals',
    type: 'boolean',
    nullable: false,
    default: false,
  })
  allowsDecimals: boolean;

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
    this.symbol = this.symbol?.trim().toUpperCase();
  }
}
