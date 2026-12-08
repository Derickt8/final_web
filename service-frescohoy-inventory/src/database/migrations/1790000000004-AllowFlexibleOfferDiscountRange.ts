import { MigrationInterface, QueryRunner } from 'typeorm';

export class AllowFlexibleOfferDiscountRange1790000000004 implements MigrationInterface {
  name = 'AllowFlexibleOfferDiscountRange1790000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "inventory"."liquidation_offer"
      DROP CONSTRAINT IF EXISTS "inventory_ck_offer_discount"
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory"."liquidation_offer"
      ADD CONSTRAINT "inventory_ck_offer_discount"
      CHECK ("discountPercentage" >= 5 AND "discountPercentage" <= 90)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "inventory"."liquidation_offer"
      DROP CONSTRAINT IF EXISTS "inventory_ck_offer_discount"
    `);

    await queryRunner.query(`
      ALTER TABLE "inventory"."liquidation_offer"
      ADD CONSTRAINT "inventory_ck_offer_discount"
      CHECK ("discountPercentage" IN (30, 45, 60))
    `);
  }
}
