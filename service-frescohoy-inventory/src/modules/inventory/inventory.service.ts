import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductEntity } from '../products/entities/product.entity';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { InventoryEntity } from './entities/inventory.entity';

export type InventoryWithExpiry = InventoryEntity & {
  daysToExpire: number | null;
};

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(InventoryEntity)
    private readonly inventoryRepository: Repository<InventoryEntity>,
    @InjectRepository(ProductEntity)
    private readonly productRepository: Repository<ProductEntity>,
  ) {}

  async create(dto: CreateInventoryDto): Promise<InventoryWithExpiry> {
    const product = await this.productRepository.findOneBy({
      id: dto.productId,
    });
    if (!product) {
      throw new BadRequestException(
        `El producto con ID ${dto.productId} no existe.`,
      );
    }

    const expirationDate = dto.expirationDate
      ? dto.expirationDate.slice(0, 10)
      : null;

    if (product.isPerishable && !expirationDate) {
      throw new BadRequestException(
        `El producto "${product.name}" es perecible y requiere fecha de caducidad.`,
      );
    }

    const record = this.inventoryRepository.create({
      productId: product.id,
      stock: Math.trunc(dto.stock),
      expirationDate,
    });

    const saved = await this.inventoryRepository.save(record);
    return this.findOne(saved.id);
  }

  async findAll(): Promise<InventoryWithExpiry[]> {
    const rows = await this.inventoryRepository
      .createQueryBuilder('inv')
      .innerJoinAndSelect('inv.product', 'product')
      .innerJoinAndSelect('product.category', 'category')
      .innerJoinAndSelect('product.unit', 'unit')
      .orderBy('inv.expirationDate', 'ASC', 'NULLS LAST')
      .addOrderBy('inv.createdAt', 'ASC')
      .getMany();

    return rows.map((row) => ({
      ...row,
      daysToExpire: this.computeDaysToExpire(row.expirationDate),
    }));
  }

  async findOne(id: string): Promise<InventoryWithExpiry> {
    const row = await this.inventoryRepository.findOne({
      where: { id },
      relations: { product: { category: true, unit: true } },
    });
    if (!row) {
      throw new NotFoundException(
        `No se encontró el registro de inventario con ID ${id}.`,
      );
    }
    return {
      ...row,
      daysToExpire: this.computeDaysToExpire(row.expirationDate),
    };
  }

  async update(
    id: string,
    dto: UpdateInventoryDto,
  ): Promise<InventoryWithExpiry> {
    const current = await this.inventoryRepository.findOne({
      where: { id },
      relations: { product: true },
    });
    if (!current) {
      throw new NotFoundException(
        `No se encontró el registro de inventario con ID ${id}.`,
      );
    }

    let product = current.product;
    if (dto.productId !== undefined && dto.productId !== current.productId) {
      const nextProduct = await this.productRepository.findOneBy({
        id: dto.productId,
      });
      if (!nextProduct) {
        throw new BadRequestException(
          `El producto con ID ${dto.productId} no existe.`,
        );
      }
      product = nextProduct;
      current.productId = nextProduct.id;
    }

    if (dto.stock !== undefined) {
      current.stock = Math.trunc(dto.stock);
    }

    if (dto.expirationDate !== undefined) {
      current.expirationDate = dto.expirationDate
        ? dto.expirationDate.slice(0, 10)
        : null;
    }

    if (product.isPerishable && !current.expirationDate) {
      throw new BadRequestException(
        `El producto "${product.name}" es perecible y requiere fecha de caducidad.`,
      );
    }

    await this.inventoryRepository.save(current);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const current = await this.inventoryRepository.findOneBy({ id });
    if (!current) {
      throw new NotFoundException(
        `No se encontró el registro de inventario con ID ${id}.`,
      );
    }
    await this.inventoryRepository.remove(current);
  }

  computeDaysToExpire(expirationDate: string | null): number | null {
    if (!expirationDate) {
      return null;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const expMs = Date.parse(`${expirationDate.slice(0, 10)}T00:00:00.000Z`);
    const todayMs = Date.parse(`${todayIso}T00:00:00.000Z`);
    return Math.round((expMs - todayMs) / 86400000);
  }
}
