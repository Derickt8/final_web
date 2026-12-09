import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyEntity } from '../../auth/entities/company.entity';
import { InventoryLotEntity } from '../inventory-lots/entities/inventory-lot.entity';
import { InventoryMovementEntity } from '../inventory-movements/entities/inventory-movement.entity';
import { LiquidationOfferEntity } from './entities/liquidation-offer.entity';
import { ProductEntity } from '../products/entities/product.entity';
import { UserEntity } from '../../auth/entities/user.entity';
import { CoreInventoryController } from './core-inventory.controller';
import { CoreInventoryService } from './core-inventory.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CompanyEntity,
      InventoryLotEntity,
      InventoryMovementEntity,
      LiquidationOfferEntity,
      ProductEntity,
      UserEntity,
    ]),
  ],
  controllers: [CoreInventoryController],
  providers: [CoreInventoryService],
  exports: [CoreInventoryService],
})
export class CoreInventoryModule {}
