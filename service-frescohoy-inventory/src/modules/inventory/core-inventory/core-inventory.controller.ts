import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Logger,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { LiquidationOfferEntity } from './entities/liquidation-offer.entity';
import {
  AuditResultDto,
  CoreInventoryService,
  DispatchResultDto,
  MonitorSummaryItemDto,
} from './core-inventory.service';
import { ChangeOfferStatusDto } from './dto/change-offer-status.dto';
import { DispatchFirstExpiringDto } from './dto/dispatch-first-expiring.dto';
import { MonitorQueryDto } from './dto/filter-monitor.dto';
import { PublishOfferDto } from './dto/publish-offer.dto';
import { RescueOfferDto } from './dto/rescue-offer.dto';
import { RunAuditDto } from './dto/run-audit.dto';
import { UpdatePickupWindowDto } from './dto/update-pickup-window.dto';

@ApiBearerAuth('bearer')
@ApiTags('Core Inventory & FrescoHoy Marketplace')
@Controller('api/v1/core-inventory')
export class CoreInventoryController {
  private readonly logger = new Logger(CoreInventoryController.name);

  constructor(private readonly coreInventoryService: CoreInventoryService) {}

  @Roles('ADMIN')
  @Post('audit')
  @ApiOperation({
    summary:
      'Execute predictive anti-waste audit crossing inventory lots, movements, and offers',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description:
      'Audit finished: expired lots written off and surplus offers published',
  })
  auditExpiringStock(
    @Body() dto: RunAuditDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<AuditResultDto> {
    this.logger.log(
      `Running predictive expiry audit for company ${req.user.idCompany}`,
    );
    return this.coreInventoryService.auditExpiringStock(
      req.user.idCompany!,
      req.user.sub,
      dto,
    );
  }

  @Roles('ADMIN')
  @Post('dispatch-fefo')
  @ApiOperation({
    summary:
      'Process internal multi-lot expiration-order dispatch inside ACID transaction with FOR UPDATE',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'FEFO dispatch completed with per-lot deduction breakdown',
  })
  dispatchFirstExpiring(
    @Body() dto: DispatchFirstExpiringDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<DispatchResultDto> {
    this.logger.log(
      `Dispatching product ${dto.idProduct} for company ${req.user.idCompany}`,
    );
    return this.coreInventoryService.dispatchFirstExpiring(
      req.user.idCompany!,
      req.user.sub,
      dto,
    );
  }

  @Roles('ADMIN')
  @Get('summary')
  @ApiOperation({
    summary: 'Retrieve summary KPI cards for the expiration monitor',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Monitor summary KPI cards retrieved successfully',
  })
  getSummary(
    @Req() req: AuthenticatedRequest,
  ): Promise<MonitorSummaryItemDto[]> {
    return this.coreInventoryService.getSummary(req.user.idCompany!);
  }

  @Roles('ADMIN')
  @Get('monitor')
  @ApiOperation({
    summary:
      'Get analytical KPIs and lot monitor crossing inventory_lot, inventory_movement, and liquidation_offer',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Analytical FEFO monitor retrieved successfully',
  })
  getDashboardMonitor(
    @Query() queryDto: MonitorQueryDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.coreInventoryService.getDashboardMonitor(
      req.user.idCompany!,
      queryDto,
    );
  }

  @Roles('CUSTOMER', 'ADMIN')
  @Get('marketplace')
  @ApiOperation({
    summary:
      'List active FrescoHoy clearance offers across participating stores',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated active liquidation offers',
  })
  getMarketplaceOffers(@Query() paginationDto: PaginationDto) {
    return this.coreInventoryService.getMarketplaceOffers(paginationDto);
  }

  @Roles('CUSTOMER', 'ADMIN')
  @Post('marketplace/:idOffer/rescue')
  @ApiOperation({
    summary:
      'Rescue discounted packs from a specific active offer using FOR UPDATE row locking',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Rescue completed within offer stock boundary',
  })
  rescueOffer(
    @Param('idOffer', ParseUUIDPipe) idOffer: string,
    @Body() dto: RescueOfferDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<DispatchResultDto> {
    this.logger.log(`Rescuing offer ${idOffer} by user ${req.user.sub}`);
    return this.coreInventoryService.rescueMarketplaceOffer(
      idOffer,
      dto,
      req.user.sub,
    );
  }

  @Roles('ADMIN')
  @Get('offers')
  @ApiOperation({
    summary: 'List liquidation offers managed by the authenticated company',
  })
  getCompanyOffers(
    @Query() paginationDto: PaginationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.coreInventoryService.getCompanyOffers(
      req.user.idCompany!,
      paginationDto,
    );
  }

  @Roles('ADMIN')
  @Get('offers/summary')
  @ApiOperation({
    summary: 'Retrieve summary KPI cards for company offers',
  })
  getCompanyOffersSummary(
    @Req() req: AuthenticatedRequest,
  ): Promise<MonitorSummaryItemDto[]> {
    return this.coreInventoryService.getCompanyOffersSummary(
      req.user.idCompany!,
    );
  }

  @Roles('ADMIN')
  @Post('offers')
  @ApiOperation({
    summary: 'Publish or update a liquidation offer for an eligible lot',
  })
  publishCompanyOffer(
    @Body() dto: PublishOfferDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<LiquidationOfferEntity> {
    return this.coreInventoryService.publishCompanyOffer(
      req.user.idCompany!,
      dto,
    );
  }

  @Roles('ADMIN')
  @Patch('offers/:idOffer/status')
  @ApiOperation({
    summary: 'Activate or pause a company liquidation offer',
  })
  changeOfferStatus(
    @Param('idOffer', ParseUUIDPipe) idOffer: string,
    @Body() dto: ChangeOfferStatusDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<LiquidationOfferEntity> {
    return this.coreInventoryService.changeOfferStatus(
      req.user.idCompany!,
      idOffer,
      dto.isActive,
    );
  }

  @Roles('ADMIN')
  @Patch('offers/:idOffer/pickup-window')
  @ApiOperation({
    summary: 'Customize pickup schedule window for an active liquidation offer',
  })
  updateOfferPickupWindow(
    @Param('idOffer', ParseUUIDPipe) idOffer: string,
    @Body() dto: UpdatePickupWindowDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<LiquidationOfferEntity> {
    return this.coreInventoryService.updateOfferPickupWindow(
      req.user.idCompany!,
      idOffer,
      dto,
    );
  }
}
