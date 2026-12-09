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

@Entity({
  name: 'category',
  schema: 'inventory',
})
@Index('inventory_idx_category_company', ['idCompany'])
@Index('inventory_uq_category_company_code', ['idCompany', 'code'], {
  unique: true,
})
@Index('inventory_idx_category_active', ['isActive'])
@Check('inventory_ck_category_code_not_empty', `btrim("code") <> ''`)
@Check('inventory_ck_category_name_not_empty', `btrim("name") <> ''`)
export class CategoryEntity {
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
    foreignKeyConstraintName: 'inventory_fk_category_company',
  })
  company: CompanyEntity;

  @Column({ name: 'code', type: 'varchar', length: 50, nullable: false })
  code: string;

  @Column({ name: 'name', type: 'varchar', length: 100, nullable: false })
  name: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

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
    this.description = this.description?.trim() || null;
  }
}
