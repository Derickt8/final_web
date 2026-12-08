import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { trimValue } from '../../../common/validators/transform.validator';

export class SignInDto {
  @ApiProperty({
    description: 'User identification or email',
    example: 'admin@frescohoy.ec',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(trimValue)
  readonly identification: string;

  @ApiProperty({
    description: 'User password',
    example: 'Admin1234*',
  })
  @IsString()
  @IsNotEmpty()
  readonly password: string;

  @ApiPropertyOptional({
    description: 'Application alias',
    example: 'frescohoy-web',
  })
  @IsOptional()
  @IsString()
  readonly alias?: string;
}
