import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { ChangeStatusDto } from '../../common/dto/change-status.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CategoryEntity } from './entities/category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(CategoryEntity)
    private readonly categoryRepository: Repository<CategoryEntity>,
  ) {}

  async create(dto: CreateCategoryDto): Promise<CategoryEntity> {
    const name = dto.name.trim();
    const existing = await this.categoryRepository.findOneBy({ name });
    if (existing) {
      throw new ConflictException(`Ya existe la categoría "${name}".`);
    }
    const category = this.categoryRepository.create({ name, isActive: true });
    return this.categoryRepository.save(category);
  }

  findAll(): Promise<CategoryEntity[]> {
    return this.categoryRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<CategoryEntity> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`No se encontró la categoría con ID ${id}.`);
    }
    return category;
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryEntity> {
    const category = await this.findOne(id);
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      const duplicate = await this.categoryRepository.findOneBy({
        id: Not(id),
        name,
      });
      if (duplicate) {
        throw new ConflictException(`Ya existe la categoría "${name}".`);
      }
      category.name = name;
    }
    return this.categoryRepository.save(category);
  }

  async changeStatus(
    id: string,
    dto: ChangeStatusDto,
  ): Promise<CategoryEntity> {
    const category = await this.findOne(id);
    category.isActive = dto.isActive;
    return this.categoryRepository.save(category);
  }

  async remove(id: string): Promise<void> {
    const category = await this.findOne(id);
    await this.categoryRepository.remove(category);
  }
}
