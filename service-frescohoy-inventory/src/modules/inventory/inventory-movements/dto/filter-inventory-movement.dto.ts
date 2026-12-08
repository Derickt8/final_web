import { IsOptional, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '../../../../common/dto/pagination.dto';

export class FilterInventoryMovementDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter movements by inventory lot identifier',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  readonly idLot?: string;
}
