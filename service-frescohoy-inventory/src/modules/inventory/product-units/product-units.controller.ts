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
import { ProductUnitEntity } from './entities/product-unit.entity';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { ChangeProductUnitStatusDto } from './dto/change-product-unit-status.dto';
import { CreateProductUnitDto } from './dto/create-product-unit.dto';
import { UpdateProductUnitDto } from './dto/update-product-unit.dto';
import {
  ProductUnitsService,
  ProductUnitSummaryItemDto,
} from './product-units.service';

@ApiBearerAuth('bearer')
@ApiTags('Product Units')
@Roles('ADMIN')
@Controller('api/v1/product-units')
export class ProductUnitsController {
  constructor(private readonly productUnitsService: ProductUnitsService) {}

  @Post()
  @ApiOperation({
    summary:
      'Create a product presentation with exact integer base-unit conversion',
  })
  create(
    @Body() dto: CreateProductUnitDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductUnitEntity> {
    return this.productUnitsService.create(req.user.idCompany!, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List company product presentations with filters' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.productUnitsService.findAll(req.user.idCompany!, paginationDto);
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Retrieve summary KPI cards for product presentations',
  })
  getSummary(
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductUnitSummaryItemDto[]> {
    return this.productUnitsService.getSummary(req.user.idCompany!);
  }

  @Get('product/:idProduct')
  @ApiOperation({
    summary: 'List active presentations for a specific product',
  })
  findByProduct(
    @Param('idProduct', ParseUUIDPipe) idProduct: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductUnitEntity[]> {
    return this.productUnitsService.findByProduct(
      req.user.idCompany!,
      idProduct,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Find product presentation by ID' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductUnitEntity> {
    return this.productUnitsService.findOne(req.user.idCompany!, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a product presentation' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductUnitDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductUnitEntity> {
    return this.productUnitsService.update(req.user.idCompany!, id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Enable or disable a product presentation' })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeProductUnitStatusDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductUnitEntity> {
    return this.productUnitsService.changeStatus(req.user.idCompany!, id, dto);
  }
}
