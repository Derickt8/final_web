import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoryEntity } from '../categories/entities/category.entity';
import { PaymentMethodEntity } from '../payment-methods/entities/payment-method.entity';
import { UnitEntity } from '../units/entities/unit.entity';
import { DiscountRulesController } from './discount-rules.controller';
import { DiscountRulesService } from './discount-rules.service';
import { DiscountRuleEntity } from './entities/discount-rule.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DiscountRuleEntity,
      CategoryEntity,
      UnitEntity,
      PaymentMethodEntity,
    ]),
  ],
  controllers: [DiscountRulesController],
  providers: [DiscountRulesService],
  exports: [DiscountRulesService],
})
export class DiscountRulesModule {}
