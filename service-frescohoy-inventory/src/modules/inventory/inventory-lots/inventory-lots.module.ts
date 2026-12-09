import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryLotEntity } from './entities/inventory-lot.entity';
import { InventoryMovementEntity } from '../inventory-movements/entities/inventory-movement.entity';
import { LiquidationOfferEntity } from '../core-inventory/entities/liquidation-offer.entity';
import { ProductEntity } from '../products/entities/product.entity';
import { ProductUnitEntity } from '../product-units/entities/product-unit.entity';
import { InventoryLotsController } from './inventory-lots.controller';
import { InventoryLotsService } from './inventory-lots.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      InventoryLotEntity,
      InventoryMovementEntity,
      LiquidationOfferEntity,
      ProductEntity,
      ProductUnitEntity,
    ]),
  ],
  controllers: [InventoryLotsController],
  providers: [InventoryLotsService],
  exports: [InventoryLotsService],
})
export class InventoryLotsModule {}
