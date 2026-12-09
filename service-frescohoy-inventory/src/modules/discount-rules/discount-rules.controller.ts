import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ChangeStatusDto } from '../../common/dto/change-status.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { DiscountRulesService } from './discount-rules.service';
import { CreateDiscountRuleDto } from './dto/create-discount-rule.dto';
import { UpdateDiscountRuleDto } from './dto/update-discount-rule.dto';

@ApiBearerAuth('bearer')
@ApiTags('Discount Rules')
@Controller('api/v1/discount-rules')
export class DiscountRulesController {
  constructor(private readonly discountRulesService: DiscountRulesService) {}

  @Roles('ADMIN')
  @Post()
  @ApiOperation({ summary: 'Crear una regla de descuento' })
  create(@Body() dto: CreateDiscountRuleDto) {
    return this.discountRulesService.create(dto);
  }

  @Roles('ADMIN', 'CUSTOMER')
  @Get()
  @ApiOperation({ summary: 'Listar reglas de descuento' })
  findAll() {
    return this.discountRulesService.findAll();
  }

  @Roles('ADMIN', 'CUSTOMER')
  @Get(':id')
  @ApiOperation({ summary: 'Obtener regla de descuento por ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.discountRulesService.findOne(id);
  }

  @Roles('ADMIN')
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar regla de descuento' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDiscountRuleDto,
  ) {
    return this.discountRulesService.update(id, dto);
  }

  @Roles('ADMIN')
  @Patch(':id/status')
  @ApiOperation({ summary: 'Activar o desactivar regla de descuento' })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeStatusDto,
  ) {
    return this.discountRulesService.changeStatus(id, dto);
  }

  @Roles('ADMIN')
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar regla de descuento' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.discountRulesService.remove(id);
  }
}
