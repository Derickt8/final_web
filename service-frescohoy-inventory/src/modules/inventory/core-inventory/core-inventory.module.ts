import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanySchema } from '../../auth/schemas/company.schema';
import { InventoryLotSchema } from '../inventory-lots/schemas/inventory-lot.schema';
import { InventoryMovementSchema } from '../inventory-movements/schemas/inventory-movement.schema';
import { LiquidationOfferSchema } from './schemas/liquidation-offer.schema';
import { ProductSchema } from '../products/schemas/product.schema';
import { UserSchema } from '../../auth/schemas/user.schema';
import { CoreInventoryController } from './core-inventory.controller';
import { CoreInventoryService } from './core-inventory.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CompanySchema,
      InventoryLotSchema,
      InventoryMovementSchema,
      LiquidationOfferSchema,
      ProductSchema,
      UserSchema,
    ]),
  ],
  controllers: [CoreInventoryController],
  providers: [CoreInventoryService],
  exports: [CoreInventoryService],
})
export class CoreInventoryModule {}
