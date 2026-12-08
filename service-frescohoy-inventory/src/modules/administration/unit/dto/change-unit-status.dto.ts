import { Type } from 'class-transformer';
import { IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChangeUnitStatusDto {
  @ApiProperty({ example: true })
  @Type(() => Boolean)
  @IsBoolean()
  readonly isActive: boolean;
}
