import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { UnitEntity } from './entities/unit.entity';
import { applyWhitelistedWhere } from '../../../common/validators/query-filter.helper';
import { ChangeUnitStatusDto } from './dto/change-unit-status.dto';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';

export type UnitSummaryItemDto = {
  id: number;
  title: string;
  count: number;
  description: string;
};

@Injectable()
export class UnitsService {
  constructor(
    @InjectRepository(UnitEntity)
    private readonly unitRepository: Repository<UnitEntity>,
  ) {}

  async create(dto: CreateUnitDto): Promise<UnitEntity> {
    const code = dto.code.trim().toUpperCase();
    const symbol = dto.symbol.trim().toUpperCase();

    const existingCode = await this.unitRepository.findOne({ where: { code } });
    if (existingCode) {
      throw new ConflictException(
        `Ya existe una presentación registrada con el código ${code}.`,
      );
    }

    const existingSymbol = await this.unitRepository.findOne({
      where: { symbol },
    });
    if (existingSymbol) {
      throw new ConflictException(
        `Ya existe una presentación registrada con el símbolo ${symbol}.`,
      );
    }

    const entity = this.unitRepository.create({
      code,
      name: dto.name.trim().replace(/\s+/g, ' '),
      symbol,
      allowsDecimals: false,
      isActive: dto.isActive ?? true,
    });
    return this.unitRepository.save(entity);
  }

  async findAll(paginationDto: PaginationDto) {
    const {
      page = 1,
      limit = 10,
      search,
      sortField = 'createdAt',
      sortOrder = 'DESC',
      where,
    } = paginationDto;

    const queryBuilder = this.unitRepository.createQueryBuilder('unit');

    if (search) {
      queryBuilder.andWhere(
        `(unit.code ILIKE :search OR unit.name ILIKE :search OR unit.symbol ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    applyWhitelistedWhere(queryBuilder, where, {
      isActive: 'unit.isActive',
      code: 'unit.code',
      symbol: 'unit.symbol',
    });

    const allowedSorts: Record<string, string> = {
      createdAt: 'unit.createdAt',
      code: 'unit.code',
      name: 'unit.name',
      symbol: 'unit.symbol',
      isActive: 'unit.isActive',
    };
    queryBuilder.orderBy(
      allowedSorts[sortField] || 'unit.createdAt',
      sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC',
    );
    queryBuilder.skip((page - 1) * limit).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();
    return { data, total, page, limit };
  }

  async getSummary(): Promise<UnitSummaryItemDto[]> {
    const stats = await this.unitRepository
      .createQueryBuilder('unit')
      .select('COUNT(unit.id)', 'totalRecords')
      .addSelect(
        `COUNT(unit.id) FILTER (WHERE unit."isActive" = true)`,
        'activeRecords',
      )
      .addSelect(
        `COUNT(unit.id) FILTER (WHERE unit."isActive" = false)`,
        'inactiveRecords',
      )
      .getRawOne<{
        totalRecords: string;
        activeRecords: string;
        inactiveRecords: string;
      }>();

    return [
      {
        id: 1,
        title: 'TOTAL PRESENTACIONES',
        count: Number(stats?.totalRecords ?? 0),
        description: 'Unidades y empaques globales configurados',
      },
      {
        id: 2,
        title: 'PRESENTACIONES ACTIVAS',
        count: Number(stats?.activeRecords ?? 0),
        description: 'Habilitadas para asignar a productos',
      },
      {
        id: 3,
        title: 'PRESENTACIONES INACTIVAS',
        count: Number(stats?.inactiveRecords ?? 0),
        description: 'Deshabilitadas temporalmente',
      },
    ];
  }

  async findOne(id: string): Promise<UnitEntity> {
    const entity = await this.unitRepository.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`No se encontró la presentación ${id}.`);
    }
    return entity;
  }

  async update(id: string, dto: UpdateUnitDto): Promise<UnitEntity> {
    const current = await this.findOne(id);
    const code = dto.code?.trim().toUpperCase() ?? current.code;
    const symbol = dto.symbol?.trim().toUpperCase() ?? current.symbol;

    const duplicateCode = await this.unitRepository.findOne({
      where: { id: Not(id), code },
    });
    if (duplicateCode) {
      throw new ConflictException(
        `Ya existe una presentación registrada con el código ${code}.`,
      );
    }

    const duplicateSymbol = await this.unitRepository.findOne({
      where: { id: Not(id), symbol },
    });
    if (duplicateSymbol) {
      throw new ConflictException(
        `Ya existe una presentación registrada con el símbolo ${symbol}.`,
      );
    }

    const merged = this.unitRepository.merge(current, {
      code,
      name: dto.name?.trim().replace(/\s+/g, ' ') ?? current.name,
      symbol,
      allowsDecimals: false,
      isActive: dto.isActive ?? current.isActive,
    });
    return this.unitRepository.save(merged);
  }

  async changeStatus(
    id: string,
    dto: ChangeUnitStatusDto,
  ): Promise<UnitEntity> {
    const current = await this.findOne(id);
    current.isActive = dto.isActive;
    return this.unitRepository.save(current);
  }
}
