import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './modules/auth/decorators/public.decorator';

@ApiTags('Health')
@Controller('api/v1')
export class AppController {
  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Service health check' })
  getHealth() {
    return {
      status: 'ok',
      service: 'service-frescohoy-inventory',
      brand: 'FrescoHoy',
      timestamp: new Date().toISOString(),
    };
  }
}
