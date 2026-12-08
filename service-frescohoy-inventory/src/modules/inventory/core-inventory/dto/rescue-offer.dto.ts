import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { trimValue } from '../../../../common/validators/transform.validator';

export class RescueOfferDto {
  @ApiProperty({
    description: 'Integer quantity of packs/units to rescue',
    example: 2,
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  readonly quantity: number;

  @ApiPropertyOptional({
    description: 'Customer rescue note',
    maxLength: 300,
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Transform(trimValue)
  readonly notes?: string;
}
