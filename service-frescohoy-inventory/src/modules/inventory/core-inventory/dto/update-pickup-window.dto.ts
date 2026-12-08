import { IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdatePickupWindowDto {
  @ApiProperty({
    description: 'Pickup start timestamp in ISO 8601 format',
    example: '2026-11-26T16:00:00.000Z',
  })
  @IsDateString()
  readonly pickupStartTime: string;

  @ApiProperty({
    description: 'Pickup end timestamp in ISO 8601 format',
    example: '2026-11-26T21:00:00.000Z',
  })
  @IsDateString()
  readonly pickupEndTime: string;
}
