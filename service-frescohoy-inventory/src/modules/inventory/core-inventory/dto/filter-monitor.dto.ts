import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '../../../../common/dto/pagination.dto';
import {
  LOT_STATES,
  type LotStateFilter,
  LotStateEnum,
} from '../../../../common/types/inventory.types';

export class MonitorQueryDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter by derived lot state',
    enum: LotStateEnum,
  })
  @IsOptional()
  @IsIn(LOT_STATES)
  readonly lotState?: LotStateFilter;

  @ApiPropertyOptional({
    description: 'Filter by product identifier',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  readonly idProduct?: string;
}
