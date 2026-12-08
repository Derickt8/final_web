import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  collapseTrimValue,
  upperTrimValue,
} from '../../../../common/validators/transform.validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'LACTEOS', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Transform(upperTrimValue)
  readonly code: string;

  @ApiProperty({ example: 'Lácteos y Refrigerados', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(collapseTrimValue)
  readonly name: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(collapseTrimValue)
  readonly description?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  readonly isActive?: boolean;
}
