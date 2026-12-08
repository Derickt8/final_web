import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import BigNumber from 'bignumber.js';
import { I18nService } from 'nestjs-i18n';
import { EntityManager, Not, Repository } from 'typeorm';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { CategorySchema } from '../categories/schemas/category.schema';
import { ProductSchema } from './schemas/product.schema';
import { ProductUnitSchema } from '../product-units/schemas/product-unit.schema';
import { UnitSchema } from '../../administration/unit/schemas/unit.schema';
import { applyWhitelistedWhere } from '../../../common/validators/query-filter.helper';
import { ChangeProductStatusDto } from './dto/change-product-status.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

export type ProductSummaryItemDto = {
  id: number;
  title: string;
  count: number;
  description: string;
};

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(ProductSchema)
    private readonly productRepository: Repository<ProductSchema>,
    @InjectRepository(CategorySchema)
    private readonly categoryRepository: Repository<CategorySchema>,
    @InjectRepository(UnitSchema)
    private readonly unitRepository: Repository<UnitSchema>,
    private readonly i18n: I18nService,
  ) {}

  async create(
    idCompany: string,
    dto: CreateProductDto,
  ): Promise<ProductSchema> {
    return this.productRepository.manager.transaction(
      async (manager: EntityManager): Promise<ProductSchema> => {
        const productRepo = manager.getRepository(ProductSchema);
        const categoryRepo = manager.getRepository(CategorySchema);
        const unitRepo = manager.getRepository(UnitSchema);
        const productUnitRepo = manager.getRepository(ProductUnitSchema);

        const code = dto.code.trim().toUpperCase();
        const existing = await productRepo.findOne({
          where: { idCompany, code },
        });
        if (existing) {
          throw new ConflictException(
            this.i18n.translate('translate.product_code_already_exists', {
              args: { code },
            }),
          );
        }

        const category = await categoryRepo.findOne({
          where: { id: dto.idCategory, idCompany },
        });
        if (!category) {
          throw new BadRequestException(
            'La categoría seleccionada no existe para este comercio.',
          );
        }

        const baseUnit = await this.resolveBaseUnit(
          unitRepo,
          dto.idBaseUnit,
          dto.unitMeasure,
        );

        const entity = productRepo.create({
          idCompany,
          idCategory: category.id,
          code,
          name: dto.name.trim(),
          categoryName: category.name,
          description: dto.description?.trim() || null,
          unitMeasure: baseUnit
            ? baseUnit.symbol
            : dto.unitMeasure?.trim().toUpperCase() || 'UND',
          basePrice: new BigNumber(dto.basePrice).toFixed(2),
          isPerishable: dto.isPerishable ?? true,
          isActive: dto.isActive ?? true,
        });
        const savedProduct = await productRepo.save(entity);

        if (baseUnit) {
          const baseProductUnit = productUnitRepo.create({
            idCompany,
            idProduct: savedProduct.id,
            idUnit: baseUnit.id,
            code: `${code}-BASE`.slice(0, 50),
            name: baseUnit.name,
            conversionFactor: 1,
            isBaseUnit: true,
            isPurchaseUnit: true,
            isSaleUnit: true,
            isActive: true,
          });
          await productUnitRepo.save(baseProductUnit);
        }

        return this.findOneWithRepo(productRepo, idCompany, savedProduct.id);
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

    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.productUnits', 'productUnits')
      .leftJoinAndSelect('productUnits.unit', 'unit')
      .where('product.idCompany = :idCompany', { idCompany });

    if (search) {
      queryBuilder.andWhere(
        `(product.code ILIKE :search OR product.name ILIKE :search OR product.categoryName ILIKE :search OR category.name ILIKE :search OR product.description ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    applyWhitelistedWhere(queryBuilder, where, {
      isActive: 'product.isActive',
      idCategory: 'product.idCategory',
      isPerishable: 'product.isPerishable',
      categoryName: 'product.categoryName',
      code: 'product.code',
      unitMeasure: 'product.unitMeasure',
    });

    const allowedSorts: Record<string, string> = {
      createdAt: 'product.createdAt',
      code: 'product.code',
      name: 'product.name',
      categoryName: 'product.categoryName',
      basePrice: 'product.basePrice',
      isPerishable: 'product.isPerishable',
      isActive: 'product.isActive',
    };
    queryBuilder.orderBy(
      allowedSorts[sortField] || 'product.createdAt',
      sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC',
    );
    queryBuilder.skip((page - 1) * limit).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();
    return { data, total, page, limit };
  }

  async getSummary(idCompany: string): Promise<ProductSummaryItemDto[]> {
    const stats = await this.productRepository
      .createQueryBuilder('product')
      .select('COUNT(*)', 'totalCount')
      .addSelect(
        `COALESCE(SUM(CASE WHEN product.isActive = true THEN 1 ELSE 0 END), 0)`,
        'activeCount',
      )
      .addSelect(
        `COALESCE(SUM(CASE WHEN product.isPerishable = true THEN 1 ELSE 0 END), 0)`,
        'perishableCount',
      )
      .addSelect(
        `COALESCE(SUM(CASE WHEN product.isPerishable = false THEN 1 ELSE 0 END), 0)`,
        'nonPerishableCount',
      )
      .where('product.idCompany = :idCompany', { idCompany })
      .getRawOne<{
        totalCount: string;
        activeCount: string;
        perishableCount: string;
        nonPerishableCount: string;
      }>();

    const totalCount = Number(stats?.totalCount ?? 0);
    const activeCount = Number(stats?.activeCount ?? 0);
    const perishableCount = Number(stats?.perishableCount ?? 0);
    const nonPerishableCount = Number(stats?.nonPerishableCount ?? 0);

    return [
      {
        id: 1,
        title: 'TOTAL PRODUCTOS',
        count: totalCount,
        description: 'Productos registrados en el catálogo',
      },
      {
        id: 2,
        title: 'PRODUCTOS ACTIVOS',
        count: activeCount,
        description: 'Habilitados para ingresos y ventas',
      },
      {
        id: 3,
        title: 'PERECEDEROS',
        count: perishableCount,
        description: 'Controlados por fecha de caducidad',
      },
      {
        id: 4,
        title: 'NO PERECEDEROS',
        count: nonPerishableCount,
        description: 'Rotación regular sin vencimiento',
      },
    ];
  }

  async findOne(idCompany: string, id: string): Promise<ProductSchema> {
    return this.findOneWithRepo(this.productRepository, idCompany, id);
  }

  async update(
    idCompany: string,
    id: string,
    dto: UpdateProductDto,
  ): Promise<ProductSchema> {
    return this.productRepository.manager.transaction(
      async (manager: EntityManager): Promise<ProductSchema> => {
        const productRepo = manager.getRepository(ProductSchema);
        const categoryRepo = manager.getRepository(CategorySchema);
        const unitRepo = manager.getRepository(UnitSchema);
        const productUnitRepo = manager.getRepository(ProductUnitSchema);

        const current = await this.findOneWithRepo(productRepo, idCompany, id);
        const code = dto.code?.trim().toUpperCase() ?? current.code;

        const duplicate = await productRepo.findOne({
          where: { id: Not(id), idCompany, code },
        });
        if (duplicate) {
          throw new ConflictException(
            this.i18n.translate('translate.product_code_already_exists', {
              args: { code },
            }),
          );
        }

        let idCategory = current.idCategory;
        let categoryName = current.categoryName;
        if (dto.idCategory) {
          const category = await categoryRepo.findOne({
            where: { id: dto.idCategory, idCompany },
          });
          if (!category) {
            throw new BadRequestException(
              'La categoría seleccionada no existe para este comercio.',
            );
          }
          idCategory = category.id;
          categoryName = category.name;
        }

        let unitMeasure =
          dto.unitMeasure?.trim().toUpperCase() ?? current.unitMeasure;
        if (dto.idBaseUnit) {
          const baseUnit = await unitRepo.findOne({
            where: { id: dto.idBaseUnit },
          });
          if (!baseUnit) {
            throw new BadRequestException(
              'La unidad base seleccionada no existe.',
            );
          }
          unitMeasure = baseUnit.symbol;
          const activeBase = await productUnitRepo.findOne({
            where: {
              idCompany,
              idProduct: id,
              isBaseUnit: true,
              isActive: true,
            },
          });
          if (activeBase) {
            activeBase.idUnit = baseUnit.id;
            activeBase.name = baseUnit.name;
            await productUnitRepo.save(activeBase);
          } else {
            const newBase = productUnitRepo.create({
              idCompany,
              idProduct: id,
              idUnit: baseUnit.id,
              code: `${code}-BASE`.slice(0, 50),
              name: baseUnit.name,
              conversionFactor: 1,
              isBaseUnit: true,
              isPurchaseUnit: true,
              isSaleUnit: true,
              isActive: true,
            });
            await productUnitRepo.save(newBase);
          }
        }

        const merged = productRepo.merge(current, {
          idCategory,
          code,
          name: dto.name?.trim() ?? current.name,
          categoryName,
          description:
            dto.description !== undefined
              ? dto.description?.trim() || null
              : current.description,
          unitMeasure,
          basePrice:
            dto.basePrice !== undefined
              ? new BigNumber(dto.basePrice).toFixed(2)
              : current.basePrice,
          isPerishable: dto.isPerishable ?? current.isPerishable,
          isActive: dto.isActive ?? current.isActive,
        });
        await productRepo.save(merged);
        return this.findOneWithRepo(productRepo, idCompany, id);
      },
    );
  }

  async changeStatus(
    idCompany: string,
    id: string,
    dto: ChangeProductStatusDto,
  ): Promise<ProductSchema> {
    const current = await this.findOne(idCompany, id);
    current.isActive = dto.isActive;
    await this.productRepository.save(current);
    return this.findOne(idCompany, id);
  }

  private async findOneWithRepo(
    repo: Repository<ProductSchema>,
    idCompany: string,
    id: string,
  ): Promise<ProductSchema> {
    const entity = await repo.findOne({
      where: { id, idCompany },
      relations: { category: true, productUnits: { unit: true } },
    });
    if (!entity) {
      throw new NotFoundException(
        this.i18n.translate('translate.product_not_found', { args: { id } }),
      );
    }
    return entity;
  }

  private async resolveBaseUnit(
    unitRepo: Repository<UnitSchema>,
    idBaseUnit?: string,
    unitMeasure?: string,
  ): Promise<UnitSchema | null> {
    if (idBaseUnit) {
      const unit = await unitRepo.findOne({ where: { id: idBaseUnit } });
      if (!unit) {
        throw new BadRequestException(
          'La unidad base seleccionada no existe en el catálogo global.',
        );
      }
      return unit;
    }
    const normalized = unitMeasure?.trim().toUpperCase();
    if (normalized) {
      const matched = await unitRepo.findOne({
        where: [{ code: normalized }, { symbol: normalized }],
      });
      if (matched) {
        return matched;
      }
    }
    return unitRepo.findOne({ where: { code: 'UND' } });
  }
}
