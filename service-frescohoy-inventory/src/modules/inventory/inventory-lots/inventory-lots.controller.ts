import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { InventoryLotEntity } from './entities/inventory-lot.entity';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { CreateInventoryLotDto } from './dto/create-inventory-lot.dto';
import { UpdateInventoryLotDto } from './dto/update-inventory-lot.dto';
import { InventoryLotsService } from './inventory-lots.service';

@ApiBearerAuth('bearer')
@ApiTags('Inventory Lots')
@Roles('ADMIN')
@Controller('api/v1/inventory-lots')
export class InventoryLotsController {
  constructor(private readonly inventoryLotsService: InventoryLotsService) {}

  @Post()
  @ApiOperation({
    summary:
      'Register a new inventory lot (with optional presentation conversion) and initial ENTRY movement',
  })
  create(
    @Body() dto: CreateInventoryLotDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<InventoryLotEntity> {
    return this.inventoryLotsService.create(
      req.user.idCompany!,
      req.user.sub,
      dto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List company inventory lots with pagination' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.inventoryLotsService.findAll(
      req.user.idCompany!,
      paginationDto,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Find inventory lot by ID with movement trace' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<InventoryLotEntity> {
    return this.inventoryLotsService.findOne(req.user.idCompany!, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update inventory lot metadata' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateInventoryLotDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<InventoryLotEntity> {
    return this.inventoryLotsService.update(req.user.idCompany!, id, dto);
  }

  @Patch(':id/block')
  @ApiOperation({
    summary: 'Block an expired or damaged lot and record EXPIRED_LOSS movement',
  })
  blockExpiredLot(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<InventoryLotEntity> {
    return this.inventoryLotsService.blockExpiredLot(
      req.user.idCompany!,
      req.user.sub,
      id,
    );
  }
}
