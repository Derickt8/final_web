import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryLotSchema } from './schemas/inventory-lot.schema';
import { InventoryMovementSchema } from '../inventory-movements/schemas/inventory-movement.schema';
import { LiquidationOfferSchema } from '../core-inventory/schemas/liquidation-offer.schema';
import { ProductSchema } from '../products/schemas/product.schema';
import { ProductUnitSchema } from '../product-units/schemas/product-unit.schema';
import { InventoryLotsController } from './inventory-lots.controller';
import { InventoryLotsService } from './inventory-lots.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      InventoryLotSchema,
      InventoryMovementSchema,
      LiquidationOfferSchema,
      ProductSchema,
      ProductUnitSchema,
    ]),
  ],
  controllers: [InventoryLotsController],
  providers: [InventoryLotsService],
  exports: [InventoryLotsService],
})
export class InventoryLotsModule {}
