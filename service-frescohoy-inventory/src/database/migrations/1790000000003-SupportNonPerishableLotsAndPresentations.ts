import { MigrationInterface, QueryRunner } from 'typeorm';

export class SupportNonPerishableLotsAndPresentations1790000000003 implements MigrationInterface {
  name = 'SupportNonPerishableLotsAndPresentations1790000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "inventory"."inventory_lot"
      DROP CONSTRAINT IF EXISTS "inventory_ck_lot_dates"
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory"."inventory_lot"
      ALTER COLUMN "expirationDate" DROP NOT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory"."inventory_lot"
      ADD CONSTRAINT "inventory_ck_lot_dates"
      CHECK ("expirationDate" IS NULL OR "expirationDate" > "entryDate")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "inventory"."inventory_lot"
      SET "expirationDate" = ("entryDate"::date + INTERVAL '365 days')::date
      WHERE "expirationDate" IS NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory"."inventory_lot"
      DROP CONSTRAINT IF EXISTS "inventory_ck_lot_dates"
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory"."inventory_lot"
      ALTER COLUMN "expirationDate" SET NOT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory"."inventory_lot"
      ADD CONSTRAINT "inventory_ck_lot_dates"
      CHECK ("expirationDate" > "entryDate")
    `);
  }
}
