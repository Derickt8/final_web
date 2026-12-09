import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreatePaymentMethodDto {
  @ApiProperty({ example: 'Tarjeta' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del método de pago es requerido' })
  @MaxLength(100)
  name: string;
}
