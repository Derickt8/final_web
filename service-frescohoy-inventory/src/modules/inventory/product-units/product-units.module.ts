import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductSchema } from '../products/schemas/product.schema';
import { ProductUnitSchema } from './schemas/product-unit.schema';
import { UnitSchema } from '../../administration/unit/schemas/unit.schema';
import { ProductUnitsController } from './product-units.controller';
import { ProductUnitsService } from './product-units.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ProductUnitSchema, ProductSchema, UnitSchema]),
  ],
  controllers: [ProductUnitsController],
  providers: [ProductUnitsService],
  exports: [ProductUnitsService],
})
export class ProductUnitsModule {}
