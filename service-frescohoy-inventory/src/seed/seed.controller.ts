import { Controller, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../modules/auth/strategies/public-strategy';
import { SeedService } from './seed.service';

@ApiTags('Seed')
@Controller('api/v1/seed')
export class SeedController {
  constructor(private readonly seedService: SeedService) {}

  @Public()
  @Post('demo')
  @ApiOperation({
    summary: 'Seed or reset FrescoHoy demonstration dataset',
  })
  runDemoSeed(@Query('reset') reset?: string) {
    return this.seedService.run(reset === 'true');
  }
}
