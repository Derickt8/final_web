import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Not, Repository } from 'typeorm';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { ProductEntity } from '../products/entities/product.entity';
import { ProductUnitEntity } from './entities/product-unit.entity';
import { UnitEntity } from '../../administration/unit/entities/unit.entity';
import { applyWhitelistedWhere } from '../../../common/validators/query-filter.helper';
import { ChangeProductUnitStatusDto } from './dto/change-product-unit-status.dto';
import { CreateProductUnitDto } from './dto/create-product-unit.dto';
import { UpdateProductUnitDto } from './dto/update-product-unit.dto';

export type ProductUnitSummaryItemDto = {
  id: number;
  title: string;
  count: number;
  description: string;
};

@Injectable()
export class ProductUnitsService {
  constructor(
    @InjectRepository(ProductUnitEntity)
    private readonly productUnitRepository: Repository<ProductUnitEntity>,
  ) {}

  async create(
    idCompany: string,
    dto: CreateProductUnitDto,
  ): Promise<ProductUnitEntity> {
    return this.productUnitRepository.manager.transaction(
      async (manager: EntityManager): Promise<ProductUnitEntity> => {
        const productUnitRepo = manager.getRepository(ProductUnitEntity);
        const productRepo = manager.getRepository(ProductEntity);
        const unitRepo = manager.getRepository(UnitEntity);

        const product = await productRepo.findOne({
          where: { id: dto.idProduct, idCompany },
        });
        if (!product) {
          throw new BadRequestException(
            'El producto seleccionado no pertenece al comercio activo.',
          );
        }

        const unit = await unitRepo.findOne({ where: { id: dto.idUnit } });
        if (!unit) {
          throw new BadRequestException(
            'La unidad global seleccionada no existe.',
          );
        }

        const code = dto.code.trim().toUpperCase();
        const existingCode = await productUnitRepo.findOne({
          where: { idCompany, code },
        });
        if (existingCode) {
          throw new ConflictException(
            `Ya existe una presentación de producto con el código ${code}.`,
          );
        }

        const isBaseUnit = dto.isBaseUnit ?? false;
        const isActive = dto.isActive ?? true;
        const conversionFactor = Math.trunc(Number(dto.conversionFactor));

        if (!Number.isInteger(conversionFactor) || conversionFactor < 1) {
          throw new BadRequestException(
            'El factor de conversión debe ser un número entero mayor o igual a 1.',
          );
        }

        if (isBaseUnit && conversionFactor !== 1) {
          throw new BadRequestException(
            'La unidad base del producto debe tener factor de conversión exactamente igual a 1.',
          );
        }

        const duplicateConfig = await productUnitRepo.findOne({
          where: {
            idCompany,
            idProduct: dto.idProduct,
            idUnit: dto.idUnit,
            conversionFactor,
          },
        });
        if (duplicateConfig) {
          throw new ConflictException(
            `Este producto ya tiene configurada la unidad "${unit.name}" con equivalencia de ${conversionFactor} unidad(es) base.`,
          );
        }

        const activeBaseUnit = await productUnitRepo.findOne({
          where: {
            idCompany,
            idProduct: dto.idProduct,
            isBaseUnit: true,
            isActive: true,
          },
        });

        if (isBaseUnit && isActive && activeBaseUnit) {
          throw new ConflictException(
            `El producto "${product.name}" ya tiene una unidad base activa (${activeBaseUnit.name}).`,
          );
        }

        if (!isBaseUnit && isActive && !activeBaseUnit) {
          throw new BadRequestException(
            `El producto "${product.name}" debe tener primero una unidad base activa (factor 1) antes de agregar presentaciones.`,
          );
        }

        const created = productUnitRepo.create({
          idCompany,
          idProduct: dto.idProduct,
          idUnit: dto.idUnit,
          code,
          name: dto.name.trim().replace(/\s+/g, ' '),
          conversionFactor,
          isBaseUnit,
          isPurchaseUnit: dto.isPurchaseUnit ?? true,
          isSaleUnit: dto.isSaleUnit ?? true,
          isActive,
        });
        const saved = await productUnitRepo.save(created);

        if (isBaseUnit && isActive) {
          product.unitMeasure = unit.symbol;
          await productRepo.save(product);
        }

        return this.findOneWithRepo(productUnitRepo, idCompany, saved.id);
      },
    );
  }

  async findAll(idCompany: string, paginationDto: PaginationDto) {
    const {
      page = 1,
      limit = 10,
      search,
      sortField = 'createdAt',
      sortOrder = 'DESC',
      where,
    } = paginationDto;

    const queryBuilder = this.productUnitRepository
      .createQueryBuilder('productUnit')
      .innerJoinAndSelect('productUnit.product', 'product')
      .innerJoinAndSelect('productUnit.unit', 'unit')
      .where('productUnit.idCompany = :idCompany', { idCompany });

    if (search) {
      queryBuilder.andWhere(
        `(productUnit.code ILIKE :search OR productUnit.name ILIKE :search OR product.code ILIKE :search OR product.name ILIKE :search OR unit.name ILIKE :search OR unit.symbol ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    applyWhitelistedWhere(queryBuilder, where, {
      idProduct: 'productUnit.idProduct',
      idUnit: 'productUnit.idUnit',
      isBaseUnit: 'productUnit.isBaseUnit',
      isPurchaseUnit: 'productUnit.isPurchaseUnit',
      isSaleUnit: 'productUnit.isSaleUnit',
      isActive: 'productUnit.isActive',
    });

    const allowedSorts: Record<string, string> = {
      createdAt: 'productUnit.createdAt',
      code: 'productUnit.code',
      name: 'productUnit.name',
      conversionFactor: 'productUnit.conversionFactor',
      isBaseUnit: 'productUnit.isBaseUnit',
      isActive: 'productUnit.isActive',
    };
    queryBuilder.orderBy(
      allowedSorts[sortField] || 'productUnit.createdAt',
      sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC',
    );
    queryBuilder.skip((page - 1) * limit).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();
    return { data, total, page, limit };
  }

  async getSummary(idCompany: string): Promise<ProductUnitSummaryItemDto[]> {
    const stats = await this.productUnitRepository
      .createQueryBuilder('productUnit')
      .select('COUNT(*)', 'totalCount')
      .addSelect(
        `COALESCE(SUM(CASE WHEN productUnit.isActive = true THEN 1 ELSE 0 END), 0)`,
        'activeCount',
      )
      .addSelect(
        `COALESCE(SUM(CASE WHEN productUnit.isBaseUnit = true AND productUnit.isActive = true THEN 1 ELSE 0 END), 0)`,
        'baseCount',
      )
      .where('productUnit.idCompany = :idCompany', { idCompany })
      .getRawOne<{
        totalCount: string;
        activeCount: string;
        baseCount: string;
      }>();

    const totalCount = Number(stats?.totalCount ?? 0);
    const activeCount = Number(stats?.activeCount ?? 0);
    const baseCount = Number(stats?.baseCount ?? 0);

    return [
      {
        id: 1,
        title: 'TOTAL PRESENTACIONES',
        count: totalCount,
        description: 'Presentaciones configuradas por producto',
      },
      {
        id: 2,
        title: 'PRESENTACIONES ACTIVAS',
        count: activeCount,
        description: 'Disponibles para ingresos y despacho',
      },
      {
        id: 3,
        title: 'UNIDADES BASE',
        count: baseCount,
        description: 'Presentaciones base activas (factor 1)',
      },
    ];
  }

  async findByProduct(
    idCompany: string,
    idProduct: string,
  ): Promise<ProductUnitEntity[]> {
    return this.productUnitRepository.find({
      where: { idCompany, idProduct, isActive: true },
      relations: { unit: true },
      order: { isBaseUnit: 'DESC', conversionFactor: 'ASC' },
    });
  }

  async findOne(idCompany: string, id: string): Promise<ProductUnitEntity> {
    return this.findOneWithRepo(this.productUnitRepository, idCompany, id);
  }

  async update(
    idCompany: string,
    id: string,
    dto: UpdateProductUnitDto,
  ): Promise<ProductUnitEntity> {
    return this.productUnitRepository.manager.transaction(
      async (manager: EntityManager): Promise<ProductUnitEntity> => {
        const productUnitRepo = manager.getRepository(ProductUnitEntity);
        const unitRepo = manager.getRepository(UnitEntity);
        const productRepo = manager.getRepository(ProductEntity);

        const current = await this.findOneWithRepo(
          productUnitRepo,
          idCompany,
          id,
        );
        const code = dto.code?.trim().toUpperCase() ?? current.code;

        const duplicateCode = await productUnitRepo.findOne({
          where: { id: Not(id), idCompany, code },
        });
        if (duplicateCode) {
          throw new ConflictException(
            `Ya existe otra presentación de producto con el código ${code}.`,
          );
        }

        const idUnit = dto.idUnit ?? current.idUnit;
        const unit = await unitRepo.findOne({ where: { id: idUnit } });
        if (!unit) {
          throw new BadRequestException(
            'La unidad global seleccionada no existe.',
          );
        }

        const isBaseUnit = dto.isBaseUnit ?? current.isBaseUnit;
        const isActive = dto.isActive ?? current.isActive;
        const conversionFactor =
          dto.conversionFactor !== undefined
            ? Math.trunc(Number(dto.conversionFactor))
            : current.conversionFactor;

        if (!Number.isInteger(conversionFactor) || conversionFactor < 1) {
          throw new BadRequestException(
            'El factor de conversión debe ser un número entero mayor o igual a 1.',
          );
        }

        if (isBaseUnit && conversionFactor !== 1) {
          throw new BadRequestException(
            'La unidad base del producto debe tener factor de conversión exactamente igual a 1.',
          );
        }

        const duplicateConfig = await productUnitRepo.findOne({
          where: {
            id: Not(id),
            idCompany,
            idProduct: current.idProduct,
            idUnit,
            conversionFactor,
          },
        });
        if (duplicateConfig) {
          throw new ConflictException(
            `Este producto ya tiene configurada esa misma unidad con equivalencia de ${conversionFactor} unidad(es) base.`,
          );
        }

        if (
          current.isBaseUnit &&
          current.isActive &&
          (!isBaseUnit || !isActive)
        ) {
          const otherActivePresentations = await productUnitRepo.count({
            where: {
              id: Not(id),
              idCompany,
              idProduct: current.idProduct,
              isActive: true,
            },
          });
          if (otherActivePresentations > 0) {
            throw new BadRequestException(
              'No se puede desactivar ni quitar la unidad base mientras existan otras presentaciones activas para este producto.',
            );
          }
        }

        if (isBaseUnit && isActive) {
          const otherBase = await productUnitRepo.findOne({
            where: {
              id: Not(id),
              idCompany,
              idProduct: current.idProduct,
              isBaseUnit: true,
              isActive: true,
            },
          });
          if (otherBase) {
            throw new ConflictException(
              `El producto ya posee otra unidad base activa (${otherBase.name}).`,
            );
          }
        }

        const merged = productUnitRepo.merge(current, {
          idUnit,
          code,
          name: dto.name?.trim().replace(/\s+/g, ' ') ?? current.name,
          conversionFactor,
          isBaseUnit,
          isPurchaseUnit: dto.isPurchaseUnit ?? current.isPurchaseUnit,
          isSaleUnit: dto.isSaleUnit ?? current.isSaleUnit,
          isActive,
        });
        await productUnitRepo.save(merged);

        if (isBaseUnit && isActive) {
          const product = await productRepo.findOne({
            where: { id: current.idProduct, idCompany },
          });
          if (product) {
            product.unitMeasure = unit.symbol;
            await productRepo.save(product);
          }
        }

        return this.findOneWithRepo(productUnitRepo, idCompany, id);
      },
    );
  }

  async changeStatus(
    idCompany: string,
    id: string,
    dto: ChangeProductUnitStatusDto,
  ): Promise<ProductUnitEntity> {
    return this.update(idCompany, id, { isActive: dto.isActive });
  }

  private async findOneWithRepo(
    repo: Repository<ProductUnitEntity>,
    idCompany: string,
    id: string,
  ): Promise<ProductUnitEntity> {
    const entity = await repo.findOne({
      where: { id, idCompany },
      relations: { product: true, unit: true },
    });
    if (!entity) {
      throw new NotFoundException(
        `No se encontró la presentación de producto con ID ${id}.`,
      );
    }
    return entity;
  }
}
