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

export class CreateUnitDto {
  @ApiProperty({ example: 'BOX', maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  @Transform(upperTrimValue)
  readonly code: string;

  @ApiProperty({ example: 'Caja', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(collapseTrimValue)
  readonly name: string;

  @ApiProperty({ example: 'CAJ', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @Transform(upperTrimValue)
  readonly symbol: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  readonly allowsDecimals?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  readonly isActive?: boolean;
}
