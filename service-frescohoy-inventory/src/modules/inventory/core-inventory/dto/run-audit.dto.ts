import { IsDateString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class RunAuditDto {
  @ApiPropertyOptional({
    description: 'Audit reference date in ISO 8601 format',
    example: '2026-11-26',
  })
  @IsOptional()
  @IsDateString()
  readonly referenceDate?: string;
}
