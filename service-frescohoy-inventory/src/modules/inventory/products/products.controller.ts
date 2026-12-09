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
import { ProductEntity } from './entities/product.entity';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { ChangeProductStatusDto } from './dto/change-product-status.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductSummaryItemDto, ProductsService } from './products.service';

@ApiBearerAuth('bearer')
@ApiTags('Products')
@Roles('ADMIN')
@Controller('api/v1/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a product linked to a category and optional base unit',
  })
  create(
    @Body() dto: CreateProductDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductEntity> {
    return this.productsService.create(req.user.idCompany!, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List company products with pagination and filters',
  })
  findAll(
    @Query() paginationDto: PaginationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.productsService.findAll(req.user.idCompany!, paginationDto);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Retrieve summary KPI cards for products' })
  getSummary(
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductSummaryItemDto[]> {
    return this.productsService.getSummary(req.user.idCompany!);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Find product by ID' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductEntity> {
    return this.productsService.findOne(req.user.idCompany!, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update product' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductEntity> {
    return this.productsService.update(req.user.idCompany!, id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Enable or disable a product' })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeProductStatusDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ProductEntity> {
    return this.productsService.changeStatus(req.user.idCompany!, id, dto);
  }
}
