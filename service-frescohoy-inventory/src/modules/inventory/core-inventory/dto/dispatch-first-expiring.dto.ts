import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { trimValue } from '../../../../common/validators/transform.validator';

export class DispatchFirstExpiringDto {
  @ApiProperty({
    description: 'Product identifier to dispatch in expiration order (FEFO)',
    format: 'uuid',
  })
  @IsUUID()
  readonly idProduct: string;

  @ApiPropertyOptional({
    description: 'Optional product presentation ID to convert to base units',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  readonly idProductUnit?: string;

  @ApiProperty({
    description: 'Requested integer quantity to dispatch',
    example: 6,
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  readonly requestedQuantity: number;

  @ApiPropertyOptional({
    description: 'Dispatch notes or voucher reference',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(trimValue)
  readonly notes?: string;

  @ApiPropertyOptional({
    description: 'Reference date override in ISO 8601 format',
  })
  @IsOptional()
  @IsDateString()
  readonly referenceDate?: string;
}
