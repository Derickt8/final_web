import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { AuthenticatedJwtUser } from '../auth/types/authenticated-user.type';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesService } from './sales.service';

@ApiBearerAuth('bearer')
@ApiTags('Sales')
@Controller('api/v1/sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Roles('ADMIN', 'CUSTOMER')
  @Post('preview')
  @ApiOperation({
    summary: 'Previsualizar totales y descuentos aplicados sin descontar stock',
  })
  previewSale(@Body() dto: CreateSaleDto) {
    return this.salesService.previewSale(dto);
  }

  @Roles('ADMIN', 'CUSTOMER')
  @Post()
  @ApiOperation({
    summary:
      'Registrar una venta, aplicar reglas de descuento y descontar stock',
  })
  createSale(
    @Body() dto: CreateSaleDto,
    @CurrentUser() user: AuthenticatedJwtUser,
  ) {
    return this.salesService.createSale(dto, user.sub);
  }

  @Roles('ADMIN', 'CUSTOMER')
  @Get()
  @ApiOperation({ summary: 'Listar ventas registradas' })
  findAll() {
    return this.salesService.findAll();
  }

  @Roles('ADMIN', 'CUSTOMER')
  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de una venta por ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.salesService.findOne(id);
  }
}
