import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class InventoryDto {
  @ApiProperty({ example: '00000000-0000-0000-0000-000000000001' })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 25 })
  @Type(() => Number)
  @IsInt()
  @Min(0, { message: 'El stock no puede ser negativo' })
  stock: number;

  @ApiPropertyOptional({ example: '2026-12-15', nullable: true })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fecha de caducidad debe tener formato YYYY-MM-DD' },
  )
  expirationDate?: string | null;
}
