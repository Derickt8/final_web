import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UnitEntity } from './entities/unit.entity';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { ChangeUnitStatusDto } from './dto/change-unit-status.dto';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import { UnitsService, UnitSummaryItemDto } from './units.service';

@ApiBearerAuth('bearer')
@ApiTags('Units')
@Roles('ADMIN')
@Controller('api/v1/units')
export class UnitsController {
  constructor(private readonly unitsService: UnitsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a global commercial presentation unit' })
  create(@Body() dto: CreateUnitDto): Promise<UnitEntity> {
    return this.unitsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List global commercial presentation units' })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.unitsService.findAll(paginationDto);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Retrieve summary KPI cards for units' })
  getSummary(): Promise<UnitSummaryItemDto[]> {
    return this.unitsService.getSummary();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Find presentation unit by ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<UnitEntity> {
    return this.unitsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update global commercial presentation unit' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUnitDto,
  ): Promise<UnitEntity> {
    return this.unitsService.update(id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Enable or disable a presentation unit' })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeUnitStatusDto,
  ): Promise<UnitEntity> {
    return this.unitsService.changeStatus(id, dto);
  }
}
