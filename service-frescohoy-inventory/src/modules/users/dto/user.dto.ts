import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import type { UserRole } from '../../auth/types/authenticated-user.type';

export class UserDto {
  @ApiProperty({ example: 'Juan Pérez' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre completo es requerido' })
  @MaxLength(150)
  fullName: string;

  @ApiProperty({ example: 'juan@frescohoy.com' })
  @IsEmail({}, { message: 'Debe ingresar un correo válido' })
  @MaxLength(150)
  email: string;

  @ApiPropertyOptional({ example: 'Cliente123*' })
  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password?: string;

  @ApiPropertyOptional({ enum: ['ADMIN', 'CUSTOMER'], default: 'CUSTOMER' })
  @IsOptional()
  @IsIn(['ADMIN', 'CUSTOMER'])
  role?: UserRole;
}
