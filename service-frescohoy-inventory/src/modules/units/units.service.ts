import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { ChangeStatusDto } from '../../common/dto/change-status.dto';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import { UnitEntity } from './entities/unit.entity';

@Injectable()
export class UnitsService {
  constructor(
    @InjectRepository(UnitEntity)
    private readonly unitRepository: Repository<UnitEntity>,
  ) {}

  async create(dto: CreateUnitDto): Promise<UnitEntity> {
    const name = dto.name.trim();
    const existing = await this.unitRepository.findOneBy({ name });
    if (existing) {
      throw new ConflictException(`Ya existe la unidad "${name}".`);
    }
    const unit = this.unitRepository.create({ name, isActive: true });
    return this.unitRepository.save(unit);
  }

  findAll(): Promise<UnitEntity[]> {
    return this.unitRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<UnitEntity> {
    const unit = await this.unitRepository.findOneBy({ id });
    if (!unit) {
      throw new NotFoundException(`No se encontró la unidad con ID ${id}.`);
    }
    return unit;
  }

  async update(id: string, dto: UpdateUnitDto): Promise<UnitEntity> {
    const unit = await this.findOne(id);
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      const duplicate = await this.unitRepository.findOneBy({
        id: Not(id),
        name,
      });
      if (duplicate) {
        throw new ConflictException(`Ya existe la unidad "${name}".`);
      }
      unit.name = name;
    }
    return this.unitRepository.save(unit);
  }

  async changeStatus(id: string, dto: ChangeStatusDto): Promise<UnitEntity> {
    const unit = await this.findOne(id);
    unit.isActive = dto.isActive;
    return this.unitRepository.save(unit);
  }

  async remove(id: string): Promise<void> {
    const unit = await this.findOne(id);
    await this.unitRepository.remove(unit);
  }
}
