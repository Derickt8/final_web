import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import BigNumber from 'bignumber.js';
import { Repository } from 'typeorm';
import { ChangeStatusDto } from '../../common/dto/change-status.dto';
import { CategoryEntity } from '../categories/entities/category.entity';
import { UnitEntity } from '../units/entities/unit.entity';
import { ProductDto } from './dto/product.dto';
import { ProductEntity } from './entities/product.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly productRepository: Repository<ProductEntity>,
    @InjectRepository(CategoryEntity)
    private readonly categoryRepository: Repository<CategoryEntity>,
    @InjectRepository(UnitEntity)
    private readonly unitRepository: Repository<UnitEntity>,
  ) {}

  async create(dto: ProductDto): Promise<ProductEntity> {
    await this.ensureRelationsExist(dto.categoryId, dto.unitId);

    const product = this.productRepository.create({
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      price: new BigNumber(dto.price)
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
        .toFixed(2),
      isPerishable: dto.isPerishable ?? true,
      categoryId: dto.categoryId,
      unitId: dto.unitId,
      isActive: true,
    });

    const saved = await this.productRepository.save(product);
    return this.findOne(saved.id);
  }

  findAll(): Promise<ProductEntity[]> {
    return this.productRepository.find({
      relations: { category: true, unit: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<ProductEntity> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: { category: true, unit: true },
    });
    if (!product) {
      throw new NotFoundException(`No se encontró el producto con ID ${id}.`);
    }
    return product;
  }

  async update(id: string, dto: ProductDto): Promise<ProductEntity> {
    const product = await this.findOne(id);
    await this.ensureRelationsExist(dto.categoryId, dto.unitId);

    if (dto.name !== undefined) product.name = dto.name.trim();
    if (dto.description !== undefined) {
      product.description = dto.description?.trim() || null;
    }
    if (dto.price !== undefined) {
      product.price = new BigNumber(dto.price)
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
        .toFixed(2);
    }
    if (dto.isPerishable !== undefined) product.isPerishable = dto.isPerishable;
    if (dto.categoryId !== undefined) product.categoryId = dto.categoryId;
    if (dto.unitId !== undefined) product.unitId = dto.unitId;

    await this.productRepository.save(product);
    return this.findOne(id);
  }

  async changeStatus(id: string, dto: ChangeStatusDto): Promise<ProductEntity> {
    const product = await this.findOne(id);
    product.isActive = dto.isActive;
    await this.productRepository.save(product);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
  }

  private async ensureRelationsExist(
    categoryId?: string,
    unitId?: string,
  ): Promise<void> {
    if (categoryId) {
      const category = await this.categoryRepository.findOneBy({
        id: categoryId,
      });
      if (!category) {
        throw new BadRequestException(
          `La categoría con ID ${categoryId} no existe.`,
        );
      }
    }

    if (unitId) {
      const unit = await this.unitRepository.findOneBy({ id: unitId });
      if (!unit) {
        throw new BadRequestException(`La unidad con ID ${unitId} no existe.`);
      }
    }
  }
}
