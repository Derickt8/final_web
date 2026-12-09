import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiscountRuleEntity } from '../discount-rules/entities/discount-rule.entity';
import { InventoryEntity } from '../inventory/entities/inventory.entity';
import { InventoryModule } from '../inventory/inventory.module';
import { PaymentMethodEntity } from '../payment-methods/entities/payment-method.entity';
import { SaleItemEntity } from './entities/sale-item.entity';
import { SaleEntity } from './entities/sale.entity';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SaleEntity,
      SaleItemEntity,
      InventoryEntity,
      PaymentMethodEntity,
      DiscountRuleEntity,
    ]),
    InventoryModule,
  ],
  controllers: [SalesController],
  providers: [SalesService],
  exports: [SalesService],
})
export class SalesModule {}
