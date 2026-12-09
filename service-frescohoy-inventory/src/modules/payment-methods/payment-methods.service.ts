import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { ChangeStatusDto } from '../../common/dto/change-status.dto';
import { CreatePaymentMethodDto } from './dto/create-payment-method.dto';
import { UpdatePaymentMethodDto } from './dto/update-payment-method.dto';
import { PaymentMethodEntity } from './entities/payment-method.entity';

@Injectable()
export class PaymentMethodsService {
  constructor(
    @InjectRepository(PaymentMethodEntity)
    private readonly paymentMethodRepository: Repository<PaymentMethodEntity>,
  ) {}

  async create(dto: CreatePaymentMethodDto): Promise<PaymentMethodEntity> {
    const name = dto.name.trim();
    const existing = await this.paymentMethodRepository.findOneBy({ name });
    if (existing) {
      throw new ConflictException(`Ya existe el método de pago "${name}".`);
    }
    const method = this.paymentMethodRepository.create({
      name,
      isActive: true,
    });
    return this.paymentMethodRepository.save(method);
  }

  findAll(): Promise<PaymentMethodEntity[]> {
    return this.paymentMethodRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<PaymentMethodEntity> {
    const method = await this.paymentMethodRepository.findOneBy({ id });
    if (!method) {
      throw new NotFoundException(
        `No se encontró el método de pago con ID ${id}.`,
      );
    }
    return method;
  }

  async update(
    id: string,
    dto: UpdatePaymentMethodDto,
  ): Promise<PaymentMethodEntity> {
    const method = await this.findOne(id);
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      const duplicate = await this.paymentMethodRepository.findOneBy({
        id: Not(id),
        name,
      });
      if (duplicate) {
        throw new ConflictException(`Ya existe el método de pago "${name}".`);
      }
      method.name = name;
    }
    return this.paymentMethodRepository.save(method);
  }

  async changeStatus(
    id: string,
    dto: ChangeStatusDto,
  ): Promise<PaymentMethodEntity> {
    const method = await this.findOne(id);
    method.isActive = dto.isActive;
    return this.paymentMethodRepository.save(method);
  }

  async remove(id: string): Promise<void> {
    const method = await this.findOne(id);
    await this.paymentMethodRepository.remove(method);
  }
}
