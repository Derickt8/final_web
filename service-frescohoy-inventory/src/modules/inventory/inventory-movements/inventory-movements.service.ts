import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import BigNumber from 'bignumber.js';
import { Repository } from 'typeorm';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { applyWhitelistedWhere } from '../../../common/validators/query-filter.helper';
import { FilterInventoryMovementDto } from './dto/filter-inventory-movement.dto';
import { InventoryMovementEntity } from './entities/inventory-movement.entity';

export type OfferOrderSummaryItemDto = {
  id: number;
  title: string;
  count: number | string;
  description: string;
};

@Injectable()
export class InventoryMovementsService {
  constructor(
    @InjectRepository(InventoryMovementEntity)
    private readonly movementRepository: Repository<InventoryMovementEntity>,
  ) {}

  async findAll(idCompany: string, paginationDto: FilterInventoryMovementDto) {
    const {
      page = 1,
      limit = 10,
      search,
      sortField = 'movementDate',
      sortOrder = 'DESC',
      where,
      idLot,
    } = paginationDto;

    const queryBuilder = this.movementRepository
      .createQueryBuilder('movement')
      .leftJoinAndSelect('movement.lot', 'lot')
      .leftJoinAndSelect('lot.product', 'product')
      .leftJoinAndSelect('movement.user', 'user')
      .where('movement.idCompany = :idCompany', { idCompany });

    if (idLot) {
      queryBuilder.andWhere('movement.idLot = :idLot', { idLot });
    }

    if (search) {
      queryBuilder.andWhere(
        `(lot.lotCode ILIKE :search OR lot.supplierName ILIKE :search OR product.name ILIKE :search OR product.code ILIKE :search OR movement.notes ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    applyWhitelistedWhere(queryBuilder, where, {
      movementType: 'movement.movementType',
      idLot: 'movement.idLot',
      idUser: 'movement.idUser',
      operationId: 'movement.operationId',
    });

    const allowedSorts: Record<string, string> = {
      movementDate: 'movement.movementDate',
      createdAt: 'movement.createdAt',
      movementType: 'movement.movementType',
      quantity: 'movement.quantity',
      appliedUnitPrice: 'movement.appliedUnitPrice',
    };
    queryBuilder.orderBy(
      allowedSorts[sortField] || 'movement.movementDate',
      sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC',
    );
    queryBuilder.skip((page - 1) * limit).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();
    return { data, total, page, limit };
  }

  async findMyRescues(idUser: string, paginationDto: PaginationDto) {
    const { page = 1, limit = 10, search, sortOrder = 'DESC' } = paginationDto;

    const queryBuilder = this.movementRepository
      .createQueryBuilder('movement')
      .innerJoinAndSelect('movement.lot', 'lot')
      .innerJoinAndSelect('lot.product', 'product')
      .innerJoinAndSelect('lot.company', 'company')
      .leftJoinAndSelect('lot.liquidationOffer', 'offer')
      .where('movement.idUser = :idUser', { idUser })
      .andWhere('movement.movementType = :movementType', {
        movementType: 'RESCUE_SALE',
      });

    if (search) {
      queryBuilder.andWhere(
        `(product.name ILIKE :search OR company.tradeName ILIKE :search OR lot.lotCode ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    queryBuilder.orderBy(
      'movement.movementDate',
      sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC',
    );
    queryBuilder.skip((page - 1) * limit).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();
    return { data, total, page, limit };
  }

  async findCompanyOfferOrders(
    idCompany: string,
    paginationDto: PaginationDto,
  ) {
    const {
      page = 1,
      limit = 10,
      search,
      sortField = 'movementDate',
      sortOrder = 'DESC',
    } = paginationDto;

    const queryBuilder = this.movementRepository
      .createQueryBuilder('movement')
      .innerJoinAndSelect('movement.lot', 'lot')
      .innerJoinAndSelect('lot.product', 'product')
      .leftJoinAndSelect('lot.liquidationOffer', 'offer')
      .leftJoinAndSelect('movement.user', 'user')
      .where('movement.idCompany = :idCompany', { idCompany })
      .andWhere('movement.movementType = :movementType', {
        movementType: 'RESCUE_SALE',
      });

    if (search) {
      queryBuilder.andWhere(
        `(product.name ILIKE :search OR product.code ILIKE :search OR lot.lotCode ILIKE :search OR user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search OR movement.notes ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    const allowedSorts: Record<string, string> = {
      movementDate: 'movement.movementDate',
      quantity: 'movement.quantity',
      appliedUnitPrice: 'movement.appliedUnitPrice',
    };
    queryBuilder.orderBy(
      allowedSorts[sortField] || 'movement.movementDate',
      sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC',
    );
    queryBuilder.skip((page - 1) * limit).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();
    return { data, total, page, limit };
  }

  async getOfferOrdersSummary(
    idCompany: string,
  ): Promise<OfferOrderSummaryItemDto[]> {
    const stats = await this.movementRepository
      .createQueryBuilder('movement')
      .select('COUNT(movement.id)', 'ordersCount')
      .addSelect('COALESCE(SUM(movement.quantity), 0)', 'unitsCount')
      .addSelect(
        'COALESCE(SUM(movement.quantity * movement."appliedUnitPrice"), 0)',
        'revenueAmount',
      )
      .where('movement.idCompany = :idCompany', { idCompany })
      .andWhere('movement.movementType = :movementType', {
        movementType: 'RESCUE_SALE',
      })
      .getRawOne<{
        ordersCount: string;
        unitsCount: string;
        revenueAmount: string;
      }>();

    const revenue = new BigNumber(stats?.revenueAmount ?? 0)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toFixed(2);

    return [
      {
        id: 1,
        title: 'PEDIDOS DE OFERTAS',
        count: Number(stats?.ordersCount ?? 0),
        description: 'Compras realizadas por clientes',
      },
      {
        id: 2,
        title: 'UNIDADES VENDIDAS',
        count: Number(stats?.unitsCount ?? 0),
        description: 'Unidades despachadas en promoción',
      },
      {
        id: 3,
        title: 'INGRESOS GENERADOS',
        count: `$${revenue}`,
        description: 'Total recaudado en ofertas',
      },
    ];
  }

  async findByLot(
    idCompany: string,
    idLot: string,
  ): Promise<InventoryMovementEntity[]> {
    return this.movementRepository.find({
      where: { idCompany, idLot },
      relations: { lot: { product: true }, user: true },
      order: { movementDate: 'DESC', createdAt: 'DESC' },
    });
  }
}
