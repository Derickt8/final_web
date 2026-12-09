import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductEntity } from '../products/entities/product.entity';
import { ProductUnitEntity } from './entities/product-unit.entity';
import { UnitEntity } from '../../administration/unit/entities/unit.entity';
import { ProductUnitsController } from './product-units.controller';
import { ProductUnitsService } from './product-units.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ProductUnitEntity, ProductEntity, UnitEntity]),
  ],
  controllers: [ProductUnitsController],
  providers: [ProductUnitsService],
  exports: [ProductUnitsService],
})
export class ProductUnitsModule {}
