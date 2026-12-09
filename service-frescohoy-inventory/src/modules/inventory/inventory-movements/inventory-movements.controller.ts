import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { FilterInventoryMovementDto } from './dto/filter-inventory-movement.dto';
import { InventoryMovementEntity } from './entities/inventory-movement.entity';
import {
  InventoryMovementsService,
  OfferOrderSummaryItemDto,
} from './inventory-movements.service';

@ApiBearerAuth('bearer')
@ApiTags('Inventory Movements')
@Controller('api/v1/inventory-movements')
export class InventoryMovementsController {
  constructor(
    private readonly inventoryMovementsService: InventoryMovementsService,
  ) {}

  @Roles('ADMIN')
  @Get()
  @ApiOperation({
    summary: 'List immutable inventory movements with pagination and filters',
  })
  findAll(
    @Query() filterDto: FilterInventoryMovementDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.inventoryMovementsService.findAll(
      req.user.idCompany!,
      filterDto,
    );
  }

  @Roles('CUSTOMER', 'ADMIN')
  @Get('my-rescues')
  @ApiOperation({
    summary: 'List liquidation rescues purchased by the authenticated user',
  })
  findMyRescues(
    @Query() paginationDto: PaginationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.inventoryMovementsService.findMyRescues(
      req.user.sub,
      paginationDto,
    );
  }

  @Roles('ADMIN')
  @Get('offer-orders')
  @ApiOperation({
    summary: 'List offer orders purchased by customers in the active company',
  })
  findCompanyOfferOrders(
    @Query() paginationDto: PaginationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.inventoryMovementsService.findCompanyOfferOrders(
      req.user.idCompany!,
      paginationDto,
    );
  }

  @Roles('ADMIN')
  @Get('offer-orders/summary')
  @ApiOperation({
    summary: 'Retrieve summary KPI cards for company offer orders',
  })
  getOfferOrdersSummary(
    @Req() req: AuthenticatedRequest,
  ): Promise<OfferOrderSummaryItemDto[]> {
    return this.inventoryMovementsService.getOfferOrdersSummary(
      req.user.idCompany!,
    );
  }

  @Roles('ADMIN')
  @Get('lot/:idLot')
  @ApiOperation({ summary: 'List immutable movements by inventory lot ID' })
  findByLot(
    @Param('idLot', ParseUUIDPipe) idLot: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<InventoryMovementEntity[]> {
    return this.inventoryMovementsService.findByLot(req.user.idCompany!, idLot);
  }
}
