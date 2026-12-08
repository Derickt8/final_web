import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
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
  trimValue,
  upperTrimValue,
} from '../../../../common/validators/transform.validator';

export class CreateInventoryLotDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  readonly idProduct: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  readonly idProductUnit?: string;

  @ApiProperty({ example: 'Lácteos de los Andes S.A.', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(trimValue)
  readonly supplierName: string;

  @ApiProperty({ example: 'LOT-2026-001', maxLength: 60 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  @Transform(upperTrimValue)
  readonly lotCode: string;

  @ApiProperty({ example: 25, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  readonly initialQuantity: number;

  @ApiProperty({ example: 3.1, minimum: 0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  readonly unitCost: number;

  @ApiProperty({ example: 6.5, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  readonly basePrice: number;

  @ApiProperty({ example: '2026-11-26' })
  @IsDateString()
  readonly entryDate: string;

  @ApiPropertyOptional({ example: '2026-12-05', nullable: true })
  @IsOptional()
  @IsDateString()
  readonly expirationDate?: string | null;
}
