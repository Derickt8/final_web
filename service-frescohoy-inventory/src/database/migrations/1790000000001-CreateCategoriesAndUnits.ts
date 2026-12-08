import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCategoriesAndUnits1790000000001 implements MigrationInterface {
  name = 'CreateCategoriesAndUnits1790000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "inventory"."category" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "idCompany" uuid NOT NULL,
        "code" varchar(50) NOT NULL,
        "name" varchar(100) NOT NULL,
        "description" text NULL,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_category" PRIMARY KEY ("id"),
        CONSTRAINT "inventory_fk_category_company" FOREIGN KEY ("idCompany") REFERENCES "inventory"."company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_ck_category_code_not_empty" CHECK (btrim("code") <> ''),
        CONSTRAINT "inventory_ck_category_name_not_empty" CHECK (btrim("name") <> '')
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_category_company" ON "inventory"."category" ("idCompany")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_category_company_code" ON "inventory"."category" ("idCompany", "code")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_category_active" ON "inventory"."category" ("isActive")`,
    );

    await queryRunner.query(`
      CREATE TABLE "inventory"."unit" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "code" varchar(30) NOT NULL,
        "name" varchar(100) NOT NULL,
        "symbol" varchar(20) NOT NULL,
        "allowsDecimals" boolean NOT NULL DEFAULT false,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_unit" PRIMARY KEY ("id"),
        CONSTRAINT "inventory_ck_unit_code_not_empty" CHECK (btrim("code") <> ''),
        CONSTRAINT "inventory_ck_unit_name_not_empty" CHECK (btrim("name") <> ''),
        CONSTRAINT "inventory_ck_unit_symbol_not_empty" CHECK (btrim("symbol") <> '')
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_unit_code" ON "inventory"."unit" ("code")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_unit_symbol" ON "inventory"."unit" ("symbol")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_unit_active" ON "inventory"."unit" ("isActive")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."unit"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."category"`);
  }
}
