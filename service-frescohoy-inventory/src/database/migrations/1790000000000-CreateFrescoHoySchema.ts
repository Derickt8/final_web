import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFrescoHoySchema1790000000000 implements MigrationInterface {
  name = 'CreateFrescoHoySchema1790000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "inventory"`);

    await queryRunner.query(`
      CREATE TABLE "inventory"."company" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "code" varchar(30) NOT NULL,
        "taxId" varchar(20) NOT NULL,
        "tradeName" varchar(150) NOT NULL,
        "address" varchar(255) NOT NULL,
        "defaultPickupStart" varchar(5) NOT NULL DEFAULT '16:00',
        "defaultPickupEnd" varchar(5) NOT NULL DEFAULT '21:00',
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_company" PRIMARY KEY ("id"),
        CONSTRAINT "inventory_ck_company_code_not_empty" CHECK (btrim("code") <> ''),
        CONSTRAINT "inventory_ck_company_trade_name_not_empty" CHECK (btrim("tradeName") <> ''),
        CONSTRAINT "inventory_ck_company_pickup_start_len" CHECK (char_length("defaultPickupStart") = 5),
        CONSTRAINT "inventory_ck_company_pickup_end_len" CHECK (char_length("defaultPickupEnd") = 5)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_company_code" ON "inventory"."company" ("code")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_company_tax_id" ON "inventory"."company" ("taxId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_company_active" ON "inventory"."company" ("isActive")`,
    );

    await queryRunner.query(`
      CREATE TABLE "inventory"."user" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "idCompany" uuid NULL,
        "identification" varchar(30) NOT NULL,
        "firstName" varchar(100) NOT NULL,
        "lastName" varchar(100) NOT NULL,
        "email" varchar(150) NOT NULL,
        "passwordHash" varchar(255) NOT NULL,
        "role" varchar(20) NOT NULL DEFAULT 'CUSTOMER',
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_user" PRIMARY KEY ("id"),
        CONSTRAINT "inventory_fk_user_company" FOREIGN KEY ("idCompany") REFERENCES "inventory"."company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_ck_user_role" CHECK ("role" IN ('ADMIN', 'CUSTOMER')),
        CONSTRAINT "inventory_ck_user_role_company" CHECK (("role" = 'ADMIN' AND "idCompany" IS NOT NULL) OR ("role" = 'CUSTOMER' AND "idCompany" IS NULL)),
        CONSTRAINT "inventory_ck_user_email_not_empty" CHECK (btrim("email") <> '')
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_user_identification" ON "inventory"."user" ("identification")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_user_email" ON "inventory"."user" ("email")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_user_company" ON "inventory"."user" ("idCompany")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_user_active" ON "inventory"."user" ("isActive")`,
    );

    await queryRunner.query(`
      CREATE TABLE "inventory"."product" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "idCompany" uuid NOT NULL,
        "code" varchar(50) NOT NULL,
        "name" varchar(160) NOT NULL,
        "categoryName" varchar(80) NOT NULL,
        "description" text NULL,
        "unitMeasure" varchar(20) NOT NULL DEFAULT 'PACK',
        "basePrice" numeric(12,2) NOT NULL,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_product" PRIMARY KEY ("id"),
        CONSTRAINT "inventory_fk_product_company" FOREIGN KEY ("idCompany") REFERENCES "inventory"."company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_ck_product_base_price" CHECK ("basePrice" > 0),
        CONSTRAINT "inventory_ck_product_code_not_empty" CHECK (btrim("code") <> ''),
        CONSTRAINT "inventory_ck_product_name_not_empty" CHECK (btrim("name") <> ''),
        CONSTRAINT "inventory_ck_product_category_not_empty" CHECK (btrim("categoryName") <> '')
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_product_company" ON "inventory"."product" ("idCompany")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_product_company_code" ON "inventory"."product" ("idCompany", "code")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_product_active" ON "inventory"."product" ("isActive")`,
    );

    await queryRunner.query(`
      CREATE TABLE "inventory"."inventory_lot" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "idCompany" uuid NOT NULL,
        "idProduct" uuid NOT NULL,
        "supplierName" varchar(150) NOT NULL,
        "lotCode" varchar(60) NOT NULL,
        "initialQuantity" integer NOT NULL,
        "currentStock" integer NOT NULL,
        "unitCost" numeric(12,2) NOT NULL,
        "basePrice" numeric(12,2) NOT NULL,
        "entryDate" date NOT NULL,
        "expirationDate" date NOT NULL,
        "isBlocked" boolean NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_lot" PRIMARY KEY ("id"),
        CONSTRAINT "inventory_fk_lot_company" FOREIGN KEY ("idCompany") REFERENCES "inventory"."company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_fk_lot_product" FOREIGN KEY ("idProduct") REFERENCES "inventory"."product"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_ck_lot_initial_qty" CHECK ("initialQuantity" > 0),
        CONSTRAINT "inventory_ck_lot_current_stock" CHECK ("currentStock" >= 0 AND "currentStock" <= "initialQuantity"),
        CONSTRAINT "inventory_ck_lot_unit_cost" CHECK ("unitCost" >= 0),
        CONSTRAINT "inventory_ck_lot_base_price" CHECK ("basePrice" > 0),
        CONSTRAINT "inventory_ck_lot_dates" CHECK ("expirationDate" > "entryDate"),
        CONSTRAINT "inventory_ck_lot_code_not_empty" CHECK (btrim("lotCode") <> ''),
        CONSTRAINT "inventory_ck_lot_supplier_not_empty" CHECK (btrim("supplierName") <> '')
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_lot_company" ON "inventory"."inventory_lot" ("idCompany")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_lot_company_expiration" ON "inventory"."inventory_lot" ("idCompany", "expirationDate")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_lot_company_product" ON "inventory"."inventory_lot" ("idCompany", "idProduct")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_lot_blocked" ON "inventory"."inventory_lot" ("isBlocked")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_lot_company_code" ON "inventory"."inventory_lot" ("idCompany", "lotCode")`,
    );

    await queryRunner.query(`
      CREATE TABLE "inventory"."inventory_movement" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "operationId" uuid NOT NULL,
        "idCompany" uuid NOT NULL,
        "idLot" uuid NOT NULL,
        "idUser" uuid NOT NULL,
        "movementType" varchar(20) NOT NULL,
        "quantity" integer NOT NULL,
        "stockQuantityBefore" integer NOT NULL,
        "stockQuantityAfter" integer NOT NULL,
        "appliedUnitPrice" numeric(12,2) NOT NULL,
        "notes" text NULL,
        "movementDate" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_movement" PRIMARY KEY ("id"),
        CONSTRAINT "inventory_fk_movement_company" FOREIGN KEY ("idCompany") REFERENCES "inventory"."company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_fk_movement_lot" FOREIGN KEY ("idLot") REFERENCES "inventory"."inventory_lot"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_fk_movement_user" FOREIGN KEY ("idUser") REFERENCES "inventory"."user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_ck_movement_type" CHECK ("movementType" IN ('ENTRY', 'FEFO_SALE', 'RESCUE_SALE', 'EXPIRED_LOSS')),
        CONSTRAINT "inventory_ck_movement_qty" CHECK ("quantity" > 0),
        CONSTRAINT "inventory_ck_movement_before" CHECK ("stockQuantityBefore" >= 0),
        CONSTRAINT "inventory_ck_movement_after" CHECK ("stockQuantityAfter" >= 0),
        CONSTRAINT "inventory_ck_movement_price" CHECK ("appliedUnitPrice" >= 0)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_movement_operation" ON "inventory"."inventory_movement" ("operationId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_movement_company" ON "inventory"."inventory_movement" ("idCompany")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_movement_lot" ON "inventory"."inventory_movement" ("idLot")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_movement_user" ON "inventory"."inventory_movement" ("idUser")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_movement_type" ON "inventory"."inventory_movement" ("movementType")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_movement_date" ON "inventory"."inventory_movement" ("movementDate")`,
    );

    await queryRunner.query(`
      CREATE TABLE "inventory"."liquidation_offer" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "idCompany" uuid NOT NULL,
        "idLot" uuid NOT NULL,
        "discountPercentage" integer NOT NULL,
        "offerPrice" numeric(12,2) NOT NULL,
        "unitsAtRisk" integer NOT NULL,
        "pickupStartTime" TIMESTAMP NOT NULL,
        "pickupEndTime" TIMESTAMP NOT NULL,
        "isScheduleCustomized" boolean NOT NULL DEFAULT false,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_liquidation_offer" PRIMARY KEY ("id"),
        CONSTRAINT "inventory_fk_offer_company" FOREIGN KEY ("idCompany") REFERENCES "inventory"."company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "inventory_fk_offer_lot" FOREIGN KEY ("idLot") REFERENCES "inventory"."inventory_lot"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "inventory_ck_offer_discount" CHECK ("discountPercentage" IN (30, 45, 60)),
        CONSTRAINT "inventory_ck_offer_price" CHECK ("offerPrice" >= 0),
        CONSTRAINT "inventory_ck_offer_units_at_risk" CHECK ("unitsAtRisk" >= 0),
        CONSTRAINT "inventory_ck_offer_pickup_window" CHECK ("pickupEndTime" > "pickupStartTime")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_offer_company" ON "inventory"."liquidation_offer" ("idCompany")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "inventory_uq_offer_lot" ON "inventory"."liquidation_offer" ("idLot")`,
    );
    await queryRunner.query(
      `CREATE INDEX "inventory_idx_offer_active" ON "inventory"."liquidation_offer" ("isActive")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE IF EXISTS "inventory"."liquidation_offer"`,
    );
    await queryRunner.query(
      `DROP TABLE IF EXISTS "inventory"."inventory_movement"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."inventory_lot"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."product"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."user"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."company"`);
  }
}
