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
import { CategoryEntity } from './entities/category.entity';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import {
  CategoriesService,
  CategorySummaryItemDto,
} from './categories.service';
import { ChangeCategoryStatusDto } from './dto/change-category-status.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiBearerAuth('bearer')
@ApiTags('Categories')
@Roles('ADMIN')
@Controller('api/v1/categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a category for the active company' })
  create(
    @Body() dto: CreateCategoryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<CategoryEntity> {
    return this.categoriesService.create(req.user.idCompany!, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List company categories with pagination' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.categoriesService.findAll(req.user.idCompany!, paginationDto);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Retrieve summary KPI cards for categories' })
  getSummary(
    @Req() req: AuthenticatedRequest,
  ): Promise<CategorySummaryItemDto[]> {
    return this.categoriesService.getSummary(req.user.idCompany!);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Find category by ID' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<CategoryEntity> {
    return this.categoriesService.findOne(req.user.idCompany!, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update category' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<CategoryEntity> {
    return this.categoriesService.update(req.user.idCompany!, id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Enable or disable a category' })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeCategoryStatusDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<CategoryEntity> {
    return this.categoriesService.changeStatus(req.user.idCompany!, id, dto);
  }
}
