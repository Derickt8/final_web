import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategorySchema } from '../categories/schemas/category.schema';
import { ProductSchema } from './schemas/product.schema';
import { ProductUnitSchema } from '../product-units/schemas/product-unit.schema';
import { UnitSchema } from '../../administration/unit/schemas/unit.schema';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductSchema,
      CategorySchema,
      UnitSchema,
      ProductUnitSchema,
    ]),
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
