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
import type { UserRole } from '../../../common/types/inventory.types';
import { CompanyEntity } from './company.entity';
import { InventoryMovementEntity } from '../../inventory/inventory-movements/entities/inventory-movement.entity';

@Entity({
  name: 'user',
  schema: 'inventory',
})
@Index('inventory_uq_user_identification', ['identification'], { unique: true })
@Index('inventory_uq_user_email', ['email'], { unique: true })
@Index('inventory_idx_user_company', ['idCompany'])
@Index('inventory_idx_user_active', ['isActive'])
@Check('inventory_ck_user_role', `"role" IN ('ADMIN', 'CUSTOMER')`)
@Check(
  'inventory_ck_user_role_company',
  `("role" = 'ADMIN' AND "idCompany" IS NOT NULL) OR ("role" = 'CUSTOMER' AND "idCompany" IS NULL)`,
)
@Check('inventory_ck_user_email_not_empty', `btrim("email") <> ''`)
export class UserEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'idCompany', type: 'uuid', nullable: true })
  idCompany: string | null;

  @ManyToOne(() => CompanyEntity, (company) => company.users, {
    nullable: true,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'idCompany',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'inventory_fk_user_company',
  })
  company: CompanyEntity | null;

  @Column({
    name: 'identification',
    type: 'varchar',
    length: 30,
    nullable: false,
  })
  identification: string;

  @Column({ name: 'firstName', type: 'varchar', length: 100, nullable: false })
  firstName: string;

  @Column({ name: 'lastName', type: 'varchar', length: 100, nullable: false })
  lastName: string;

  @Column({ name: 'email', type: 'varchar', length: 150, nullable: false })
  email: string;

  @Column({
    name: 'passwordHash',
    type: 'varchar',
    length: 255,
    nullable: false,
    select: false,
  })
  passwordHash: string;

  @Column({
    name: 'role',
    type: 'varchar',
    length: 20,
    nullable: false,
    default: 'CUSTOMER',
  })
  role: UserRole;

  @Column({
    name: 'isActive',
    type: 'boolean',
    nullable: false,
    default: true,
  })
  isActive: boolean;

  @OneToMany(() => InventoryMovementEntity, (movement) => movement.user)
  movements: InventoryMovementEntity[];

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
    this.identification = this.identification?.trim();
    this.firstName = this.firstName?.trim();
    this.lastName = this.lastName?.trim();
    this.email = this.email?.trim().toLowerCase();
    this.role = (this.role?.trim().toUpperCase() || 'CUSTOMER') as UserRole;
  }
}
