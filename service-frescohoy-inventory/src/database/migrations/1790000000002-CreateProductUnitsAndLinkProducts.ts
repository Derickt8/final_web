import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductUnitsAndLinkProducts1790000000002 implements MigrationInterface {
  name = 'CreateProductUnitsAndLinkProducts1790000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "inventory"."product"
      ADD COLUMN "idCategory" uuid NULL,
      ADD COLUMN "isPerishable" boolean NOT NULL DEFAULT true
    `);

    await queryRunner.query(`
      INSERT INTO "inventory"."category" ("idCompany", "code", "name", "description", "isActive")
      SELECT DISTINCT
        p."idCompany",
        UPPER(REGEXP_REPLACE(LEFT(btrim(p."categoryName"), 30), '[^A-Za-z0-9]+', '_', 'g')),
        LEFT(btrim(p."categoryName"), 100),
        'Categoría migrada automáticamente desde catálogo de productos',
        true
      FROM "inventory"."product" p
      WHERE NOT EXISTS (
        SELECT 1
        FROM "inventory"."category" c
        WHERE c."idCompany" = p."idCompany"
          AND LOWER(btrim(c."name")) = LOWER(btrim(p."categoryName"))
      )
      ON CONFLICT DO NOTHING
    `);

    await queryRunner.query(`
      UPDATE "inventory"."product" p
      SET "idCategory" = c."id"
      FROM "inventory"."category" c
      WHERE c."idCompany" = p."idCompany"
        AND LOWER(btrim(c."name")) = LOWER(btrim(p."categoryName"))
        AND p."idCategory" IS NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory"."product"
      ALTER COLUMN "idCategory" SET NOT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory"."product"
      ADD CONSTRAINT "inventory_fk_product_category"
      FOREIGN KEY ("idCategory") REFERENCES "inventory"."category"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE
    `);

    await queryRunner.query(
      `CREATE INDEX "inventory_idx_product_category" ON "inventory"."product" ("idCategory")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_product_perishable" ON "inventory"."product" ("isPerishable")`,
    );

    await queryRunner.query(`
      CREATE TABLE "inventory"."product_unit" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "idCompany" uuid NOT NULL,
        "idProduct" uuid NOT NULL,
        "idUnit" uuid NOT NULL,
        "code" varchar(50) NOT NULL,
        "name" varchar(150) NOT NULL,
        "conversionFactor" integer NOT NULL DEFAULT 1,
        "isBaseUnit" boolean NOT NULL DEFAULT false,
        "isPurchaseUnit" boolean NOT NULL DEFAULT true,
        "isSaleUnit" boolean NOT NULL DEFAULT true,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_product_unit" PRIMARY KEY ("id"),
        CONSTRAINT "inventory_fk_product_unit_company" FOREIGN KEY ("idCompany") REFERENCES "inventory"."company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_fk_product_unit_product" FOREIGN KEY ("idProduct") REFERENCES "inventory"."product"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_fk_product_unit_unit" FOREIGN KEY ("idUnit") REFERENCES "inventory"."unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_ck_product_unit_factor" CHECK ("conversionFactor" >= 1),
        CONSTRAINT "inventory_ck_product_unit_base_factor" CHECK ("isBaseUnit" = false OR "conversionFactor" = 1),
        CONSTRAINT "inventory_ck_product_unit_code_not_empty" CHECK (btrim("code") <> ''),
        CONSTRAINT "inventory_ck_product_unit_name_not_empty" CHECK (btrim("name") <> '')
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "inventory_idx_product_unit_company" ON "inventory"."product_unit" ("idCompany")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_product_unit_product" ON "inventory"."product_unit" ("idProduct")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_product_unit_unit" ON "inventory"."product_unit" ("idUnit")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_product_unit_company_product" ON "inventory"."product_unit" ("idCompany", "idProduct")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_product_unit_company_code" ON "inventory"."product_unit" ("idCompany", "code")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_product_unit_config" ON "inventory"."product_unit" ("idCompany", "idProduct", "idUnit", "conversionFactor")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_product_unit_base" ON "inventory"."product_unit" ("idCompany", "idProduct") WHERE "isBaseUnit" = true AND "isActive" = true`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_product_unit_active" ON "inventory"."product_unit" ("isActive")`,
    );

    await queryRunner.query(`
      INSERT INTO "inventory"."unit" ("code", "name", "symbol", "allowsDecimals", "isActive")
      VALUES ('UND', 'Unidad', 'UND', false, true)
      ON CONFLICT ("code") DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "inventory"."product_unit" (
        "idCompany", "idProduct", "idUnit", "code", "name",
        "conversionFactor", "isBaseUnit", "isPurchaseUnit", "isSaleUnit", "isActive"
      )
      SELECT
        p."idCompany",
        p."id",
        COALESCE(u."id", fallback_u."id"),
        LEFT(p."code" || '-BASE', 50),
        COALESCE(u."name", fallback_u."name"),
        1,
        true,
        true,
        true,
        true
      FROM "inventory"."product" p
      LEFT JOIN "inventory"."unit" u
        ON UPPER(u."code") = UPPER(p."unitMeasure")
      CROSS JOIN LATERAL (
        SELECT "id", "name"
        FROM "inventory"."unit"
        WHERE "code" = 'UND'
        LIMIT 1
      ) fallback_u
      ON CONFLICT DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."product_unit"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "inventory"."inventory_idx_product_perishable"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "inventory"."inventory_idx_product_category"`,
    );
    await queryRunner.query(`
      ALTER TABLE "inventory"."product"
      DROP CONSTRAINT IF EXISTS "inventory_fk_product_category"
    `);
    await queryRunner.query(`
      ALTER TABLE "inventory"."product"
      DROP COLUMN IF EXISTS "isPerishable",
      DROP COLUMN IF EXISTS "idCategory"
    `);
  }
}
