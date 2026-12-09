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
import { PaymentMethodEntity } from '../payment-methods/entities/payment-method.entity';
import { UnitEntity } from '../units/entities/unit.entity';
import { DiscountRuleDto } from './dto/discount-rule.dto';
import { DiscountRuleEntity } from './entities/discount-rule.entity';

@Injectable()
export class DiscountRulesService {
  constructor(
    @InjectRepository(DiscountRuleEntity)
    private readonly ruleRepository: Repository<DiscountRuleEntity>,
    @InjectRepository(CategoryEntity)
    private readonly categoryRepository: Repository<CategoryEntity>,
    @InjectRepository(UnitEntity)
    private readonly unitRepository: Repository<UnitEntity>,
    @InjectRepository(PaymentMethodEntity)
    private readonly paymentMethodRepository: Repository<PaymentMethodEntity>,
  ) {}

  async create(dto: DiscountRuleDto): Promise<DiscountRuleEntity> {
    await this.ensureOptionalRelationsExist(dto);

    const rule = this.ruleRepository.create({
      name: dto.name.trim(),
      discountPercent: new BigNumber(dto.discountPercent)
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
        .toFixed(2),
      categoryId: dto.categoryId ?? null,
      unitId: dto.unitId ?? null,
      paymentMethodId: dto.paymentMethodId ?? null,
      minQuantity: dto.minQuantity ?? null,
      maxDaysToExpire: dto.maxDaysToExpire ?? null,
      isActive: true,
    });

    const saved = await this.ruleRepository.save(rule);
    return this.findOne(saved.id);
  }

  findAll(): Promise<DiscountRuleEntity[]> {
    return this.ruleRepository.find({
      relations: { category: true, unit: true, paymentMethod: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<DiscountRuleEntity> {
    const rule = await this.ruleRepository.findOne({
      where: { id },
      relations: { category: true, unit: true, paymentMethod: true },
    });
    if (!rule) {
      throw new NotFoundException(
        `No se encontró la regla de descuento con ID ${id}.`,
      );
    }
    return rule;
  }

  async update(id: string, dto: DiscountRuleDto): Promise<DiscountRuleEntity> {
    const rule = await this.findOne(id);
    await this.ensureOptionalRelationsExist(dto);

    if (dto.name !== undefined) rule.name = dto.name.trim();
    if (dto.discountPercent !== undefined) {
      rule.discountPercent = new BigNumber(dto.discountPercent)
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
        .toFixed(2);
    }
    if (dto.categoryId !== undefined) rule.categoryId = dto.categoryId ?? null;
    if (dto.unitId !== undefined) rule.unitId = dto.unitId ?? null;
    if (dto.paymentMethodId !== undefined) {
      rule.paymentMethodId = dto.paymentMethodId ?? null;
    }
    if (dto.minQuantity !== undefined) {
      rule.minQuantity = dto.minQuantity ?? null;
    }
    if (dto.maxDaysToExpire !== undefined) {
      rule.maxDaysToExpire = dto.maxDaysToExpire ?? null;
    }

    await this.ruleRepository.save(rule);
    return this.findOne(id);
  }

  async changeStatus(
    id: string,
    dto: ChangeStatusDto,
  ): Promise<DiscountRuleEntity> {
    const rule = await this.findOne(id);
    rule.isActive = dto.isActive;
    await this.ruleRepository.save(rule);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const rule = await this.findOne(id);
    await this.ruleRepository.remove(rule);
  }

  private async ensureOptionalRelationsExist(
    dto: Partial<DiscountRuleDto>,
  ): Promise<void> {
    if (dto.categoryId) {
      const exists = await this.categoryRepository.findOneBy({
        id: dto.categoryId,
      });
      if (!exists) {
        throw new BadRequestException(
          `La categoría con ID ${dto.categoryId} no existe.`,
        );
      }
    }

    if (dto.unitId) {
      const exists = await this.unitRepository.findOneBy({ id: dto.unitId });
      if (!exists) {
        throw new BadRequestException(
          `La unidad con ID ${dto.unitId} no existe.`,
        );
      }
    }

    if (dto.paymentMethodId) {
      const exists = await this.paymentMethodRepository.findOneBy({
        id: dto.paymentMethodId,
      });
      if (!exists) {
        throw new BadRequestException(
          `El método de pago con ID ${dto.paymentMethodId} no existe.`,
        );
      }
    }
  }
}
