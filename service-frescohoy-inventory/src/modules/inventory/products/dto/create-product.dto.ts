import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  collapseTrimValue,
  upperTrimValue,
} from '../../../../common/validators/transform.validator';

export class CreateProductDto {
  @ApiProperty({ example: 'YOG-GRIEGO-6X', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Transform(upperTrimValue)
  readonly code: string;

  @ApiProperty({ example: 'Pack Yogurt Griego Natural x6', maxLength: 160 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  @Transform(collapseTrimValue)
  readonly name: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  readonly idCategory: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  readonly idBaseUnit?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @Transform(collapseTrimValue)
  readonly description?: string | null;

  @ApiPropertyOptional({ example: 'UND', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Transform(upperTrimValue)
  readonly unitMeasure?: string;

  @ApiProperty({ example: 6.5, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  readonly basePrice: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  readonly isPerishable?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  readonly isActive?: boolean;
}
