import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Not, Repository } from 'typeorm';
import { ChangeStatusDto } from '../../common/dto/change-status.dto';
import { UserDto } from './dto/user.dto';
import { UserEntity } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async create(dto: UserDto): Promise<UserEntity> {
    if (!dto.password) {
      throw new BadRequestException('La contraseña es requerida');
    }
    const email = dto.email.trim().toLowerCase();
    const existing = await this.userRepository.findOneBy({ email });
    if (existing) {
      throw new ConflictException(
        `Ya existe un usuario con el correo ${email}.`,
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepository.create({
      fullName: dto.fullName.trim(),
      email,
      passwordHash,
      role: dto.role ?? 'CUSTOMER',
      isActive: true,
    });

    const saved = await this.userRepository.save(user);
    return this.findOne(saved.id);
  }

  findAll(): Promise<UserEntity[]> {
    return this.userRepository.find({ order: { fullName: 'ASC' } });
  }

  async findOne(id: string): Promise<UserEntity> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`No se encontró el usuario con ID ${id}.`);
    }
    return user;
  }

  findActiveByEmailWithPassword(email: string): Promise<UserEntity | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: email.trim().toLowerCase() })
      .andWhere('user.isActive = true')
      .getOne();
  }

  async update(id: string, dto: UserDto): Promise<UserEntity> {
    const user = await this.findOne(id);

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      const duplicate = await this.userRepository.findOneBy({
        id: Not(id),
        email,
      });
      if (duplicate) {
        throw new ConflictException(
          `Ya existe un usuario con el correo ${email}.`,
        );
      }
      user.email = email;
    }

    if (dto.fullName !== undefined) user.fullName = dto.fullName.trim();
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.password !== undefined) {
      user.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    await this.userRepository.save(user);
    return this.findOne(id);
  }

  async changeStatus(id: string, dto: ChangeStatusDto): Promise<UserEntity> {
    const user = await this.findOne(id);
    user.isActive = dto.isActive;
    await this.userRepository.save(user);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepository.remove(user);
  }
}
