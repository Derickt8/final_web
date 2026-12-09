import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { CategoryEntity } from './entities/category.entity';
import { applyWhitelistedWhere } from '../../../common/validators/query-filter.helper';
import { ChangeCategoryStatusDto } from './dto/change-category-status.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

export type CategorySummaryItemDto = {
  id: number;
  title: string;
  count: number;
  description: string;
};

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(CategoryEntity)
    private readonly categoryRepository: Repository<CategoryEntity>,
  ) {}

  async create(
    idCompany: string,
    dto: CreateCategoryDto,
  ): Promise<CategoryEntity> {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.categoryRepository.findOne({
      where: { idCompany, code },
    });
    if (existing) {
      throw new ConflictException(
        `Ya existe una categoría registrada con el código ${code}.`,
      );
    }

    const entity = this.categoryRepository.create({
      idCompany,
      code,
      name: dto.name.trim().replace(/\s+/g, ' '),
      description: dto.description?.trim() || null,
      isActive: dto.isActive ?? true,
    });
    return this.categoryRepository.save(entity);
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

    const queryBuilder = this.categoryRepository
      .createQueryBuilder('category')
      .where('category.idCompany = :idCompany', { idCompany });

    if (search) {
      queryBuilder.andWhere(
        `(category.code ILIKE :search OR category.name ILIKE :search OR category.description ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    applyWhitelistedWhere(queryBuilder, where, {
      isActive: 'category.isActive',
      code: 'category.code',
      name: 'category.name',
    });

    const allowedSorts: Record<string, string> = {
      createdAt: 'category.createdAt',
      code: 'category.code',
      name: 'category.name',
      isActive: 'category.isActive',
    };
    queryBuilder.orderBy(
      allowedSorts[sortField] || 'category.createdAt',
      sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC',
    );
    queryBuilder.skip((page - 1) * limit).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();
    return { data, total, page, limit };
  }

  async getSummary(idCompany: string): Promise<CategorySummaryItemDto[]> {
    const stats = await this.categoryRepository
      .createQueryBuilder('category')
      .select('COUNT(category.id)', 'totalRecords')
      .addSelect(
        `COUNT(category.id) FILTER (WHERE category."isActive" = true)`,
        'activeRecords',
      )
      .addSelect(
        `COUNT(category.id) FILTER (WHERE category."isActive" = false)`,
        'inactiveRecords',
      )
      .where('category.idCompany = :idCompany', { idCompany })
      .getRawOne<{
        totalRecords: string;
        activeRecords: string;
        inactiveRecords: string;
      }>();

    return [
      {
        id: 1,
        title: 'TOTAL CATEGORÍAS',
        count: Number(stats?.totalRecords ?? 0),
        description: 'Categorías registradas en el catálogo',
      },
      {
        id: 2,
        title: 'CATEGORÍAS ACTIVAS',
        count: Number(stats?.activeRecords ?? 0),
        description: 'Disponibles para asociar a productos',
      },
      {
        id: 3,
        title: 'CATEGORÍAS INACTIVAS',
        count: Number(stats?.inactiveRecords ?? 0),
        description: 'Deshabilitadas temporalmente',
      },
    ];
  }

  async findOne(idCompany: string, id: string): Promise<CategoryEntity> {
    const entity = await this.categoryRepository.findOne({
      where: { id, idCompany },
    });
    if (!entity) {
      throw new NotFoundException(`No se encontró la categoría ${id}.`);
    }
    return entity;
  }

  async update(
    idCompany: string,
    id: string,
    dto: UpdateCategoryDto,
  ): Promise<CategoryEntity> {
    const current = await this.findOne(idCompany, id);
    const code = dto.code?.trim().toUpperCase() ?? current.code;

    const duplicate = await this.categoryRepository.findOne({
      where: { id: Not(id), idCompany, code },
    });
    if (duplicate) {
      throw new ConflictException(
        `Ya existe una categoría registrada con el código ${code}.`,
      );
    }

    const merged = this.categoryRepository.merge(current, {
      code,
      name: dto.name?.trim().replace(/\s+/g, ' ') ?? current.name,
      description:
        dto.description !== undefined
          ? dto.description?.trim() || null
          : current.description,
      isActive: dto.isActive ?? current.isActive,
    });
    return this.categoryRepository.save(merged);
  }

  async changeStatus(
    idCompany: string,
    id: string,
    dto: ChangeCategoryStatusDto,
  ): Promise<CategoryEntity> {
    const current = await this.findOne(idCompany, id);
    current.isActive = dto.isActive;
    return this.categoryRepository.save(current);
  }
}
