import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import type { UserRole } from '../types/authenticated-user.type';

export class RegisterDto {
  @ApiProperty({ example: 'Juan Pérez' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre completo es requerido' })
  fullName: string;

  @ApiProperty({ example: 'cliente@frescohoy.com' })
  @IsEmail({}, { message: 'Debe ingresar un correo válido' })
  email: string;

  @ApiProperty({ example: 'Cliente123*' })
  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;

  @ApiPropertyOptional({ enum: ['ADMIN', 'CUSTOMER'], default: 'CUSTOMER' })
  @IsOptional()
  @IsIn(['ADMIN', 'CUSTOMER'])
  role?: UserRole;
}
