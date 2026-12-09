import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInitialSchema1790000000000 implements MigrationInterface {
  name = 'CreateInitialSchema1790000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "inventory"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TABLE "inventory"."user" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "full_name" varchar(150) NOT NULL,
        "email" varchar(150) NOT NULL,
        "password_hash" varchar(255) NOT NULL,
        "role" varchar(20) NOT NULL DEFAULT 'CUSTOMER',
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_user" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_inventory_user_email" UNIQUE ("email"),
        CONSTRAINT "CK_inventory_user_role" CHECK ("role" IN ('ADMIN', 'CUSTOMER'))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."category" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" varchar(100) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_category" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_inventory_category_name" UNIQUE ("name")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."unit" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" varchar(100) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_unit" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_inventory_unit_name" UNIQUE ("name")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."payment_method" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" varchar(100) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_payment_method" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_inventory_payment_method_name" UNIQUE ("name")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."product" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" varchar(150) NOT NULL,
        "description" text NULL,
        "price" numeric(12,2) NOT NULL,
        "is_perishable" boolean NOT NULL DEFAULT true,
        "category_id" uuid NOT NULL,
        "unit_id" uuid NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_product" PRIMARY KEY ("id"),
        CONSTRAINT "CK_inventory_product_price" CHECK ("price" > 0),
        CONSTRAINT "FK_inventory_product_category" FOREIGN KEY ("category_id") REFERENCES "inventory"."category"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "FK_inventory_product_unit" FOREIGN KEY ("unit_id") REFERENCES "inventory"."unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."inventory" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "product_id" uuid NOT NULL,
        "stock" integer NOT NULL DEFAULT 0,
        "expiration_date" date NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_inventory" PRIMARY KEY ("id"),
        CONSTRAINT "CK_inventory_stock" CHECK ("stock" >= 0),
        CONSTRAINT "FK_inventory_product" FOREIGN KEY ("product_id") REFERENCES "inventory"."product"("id") ON DELETE RESTRICT ON UPDATE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."discount_rule" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" varchar(150) NOT NULL,
        "discount_percent" numeric(5,2) NOT NULL,
        "category_id" uuid NULL,
        "unit_id" uuid NULL,
        "payment_method_id" uuid NULL,
        "min_quantity" integer NULL,
        "max_days_to_expire" integer NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_discount_rule" PRIMARY KEY ("id"),
        CONSTRAINT "CK_inventory_discount_percent" CHECK ("discount_percent" > 0 AND "discount_percent" <= 100),
        CONSTRAINT "CK_inventory_discount_min_qty" CHECK ("min_quantity" IS NULL OR "min_quantity" >= 1),
        CONSTRAINT "CK_inventory_discount_max_days" CHECK ("max_days_to_expire" IS NULL OR "max_days_to_expire" >= 0),
        CONSTRAINT "FK_inventory_rule_category" FOREIGN KEY ("category_id") REFERENCES "inventory"."category"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "FK_inventory_rule_unit" FOREIGN KEY ("unit_id") REFERENCES "inventory"."unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "FK_inventory_rule_payment_method" FOREIGN KEY ("payment_method_id") REFERENCES "inventory"."payment_method"("id") ON DELETE RESTRICT ON UPDATE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."sale" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "payment_method_id" uuid NOT NULL,
        "user_id" uuid NULL,
        "subtotal" numeric(12,2) NOT NULL,
        "total_discount" numeric(12,2) NOT NULL,
        "total" numeric(12,2) NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_inventory_sale" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_sale_payment_method" FOREIGN KEY ("payment_method_id") REFERENCES "inventory"."payment_method"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "FK_inventory_sale_user" FOREIGN KEY ("user_id") REFERENCES "inventory"."user"("id") ON DELETE SET NULL ON UPDATE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."sale_item" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "sale_id" uuid NOT NULL,
        "inventory_id" uuid NOT NULL,
        "quantity" integer NOT NULL,
        "unit_price" numeric(12,2) NOT NULL,
        "discount_percent" numeric(5,2) NOT NULL,
        "discount_applied" numeric(12,2) NOT NULL,
        "line_total" numeric(12,2) NOT NULL,
        CONSTRAINT "PK_inventory_sale_item" PRIMARY KEY ("id"),
        CONSTRAINT "CK_inventory_sale_item_qty" CHECK ("quantity" > 0),
        CONSTRAINT "FK_inventory_sale_item_sale" FOREIGN KEY ("sale_id") REFERENCES "inventory"."sale"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "FK_inventory_sale_item_inventory" FOREIGN KEY ("inventory_id") REFERENCES "inventory"."inventory"("id") ON DELETE RESTRICT ON UPDATE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."sale_item"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."sale"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."discount_rule"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."inventory"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."product"`);
    await queryRunner.query(
      `DROP TABLE IF EXISTS "inventory"."payment_method"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."unit"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."category"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."user"`);
  }
}
