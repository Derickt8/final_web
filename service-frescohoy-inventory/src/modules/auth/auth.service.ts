import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { UserEntity } from './entities/user.entity';
import { SignInDto } from './dto/signin.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly jwtService: JwtService,
  ) {}

  async signIn(dto: SignInDto) {
    const identifier = dto.identification.trim();
    const user = await this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.company', 'company')
      .addSelect('user.passwordHash')
      .where('user.isActive = true')
      .andWhere(
        '(user.identification = :identifier OR LOWER(user.email) = LOWER(:identifier))',
        { identifier },
      )
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    if (user.role === 'ADMIN' && (!user.company || !user.company.isActive)) {
      throw new UnauthorizedException('La empresa asociada no está activa');
    }

    const payload = {
      sub: user.id,
      idCompany: user.idCompany,
      role: user.role,
      email: user.email,
      identification: user.identification,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        sub: user.id,
        username: user.email,
        name: `${user.firstName} ${user.lastName}`.trim(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        identification: user.identification,
        isActive: user.isActive,
        company: user.company
          ? {
              id: user.company.id,
              code: user.company.code,
              name: user.company.tradeName,
              address: user.company.address,
            }
          : null,
      },
      application: {
        id: 'app-frescohoy-inventory',
        alias: dto.alias || 'frescohoy-web',
        name: 'FrescoHoy · Calidad del día a mejor precio',
      },
      role: {
        id: user.role,
        name: user.role,
        description:
          user.role === 'ADMIN'
            ? 'Administrador de Comercio'
            : 'Cliente Comprador',
      },
      menu: [],
      address: {},
    };
  }
}
