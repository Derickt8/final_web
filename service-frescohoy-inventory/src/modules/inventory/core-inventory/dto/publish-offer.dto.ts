import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PublishOfferDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  readonly idLot: string;

  @ApiProperty({ example: 30, minimum: 5, maximum: 90 })
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(90)
  readonly discountPercentage: number;

  @ApiPropertyOptional({ example: 10, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  readonly unitsAtRisk?: number;

  @ApiPropertyOptional({ example: '2026-11-26T16:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  readonly pickupStartTime?: string;

  @ApiPropertyOptional({ example: '2026-11-26T21:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  readonly pickupEndTime?: string;
}
