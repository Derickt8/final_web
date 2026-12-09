import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateUnitDto {
  @ApiProperty({ example: 'Caja' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la unidad es requerido' })
  @MaxLength(100)
  name: string;
}
