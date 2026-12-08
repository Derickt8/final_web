import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import BigNumber from 'bignumber.js';
import { randomUUID } from 'crypto';
import { I18nService } from 'nestjs-i18n';
import { EntityManager, Repository } from 'typeorm';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { InventoryLotSchema } from './schemas/inventory-lot.schema';
import { InventoryMovementSchema } from '../inventory-movements/schemas/inventory-movement.schema';
import { LiquidationOfferSchema } from '../core-inventory/schemas/liquidation-offer.schema';
import { ProductSchema } from '../products/schemas/product.schema';
import { ProductUnitSchema } from '../product-units/schemas/product-unit.schema';
import { applyWhitelistedWhere } from '../../../common/validators/query-filter.helper';
import { CreateInventoryLotDto } from './dto/create-inventory-lot.dto';
import { UpdateInventoryLotDto } from './dto/update-inventory-lot.dto';

@Injectable()
export class InventoryLotsService {
  constructor(
    @InjectRepository(InventoryLotSchema)
    private readonly inventoryLotRepository: Repository<InventoryLotSchema>,
    private readonly i18n: I18nService,
  ) {}

  async create(
    idCompany: string,
    idUser: string,
    dto: CreateInventoryLotDto,
  ): Promise<InventoryLotSchema> {
    const entryIso = dto.entryDate.slice(0, 10);
    const expirationIso = dto.expirationDate
      ? dto.expirationDate.slice(0, 10)
      : null;

    return this.inventoryLotRepository.manager.transaction(
      async (manager: EntityManager): Promise<InventoryLotSchema> => {
        const lotRepository = manager.getRepository(InventoryLotSchema);
        const productRepository = manager.getRepository(ProductSchema);
        const productUnitRepository = manager.getRepository(ProductUnitSchema);
        const movementRepository = manager.getRepository(
          InventoryMovementSchema,
        );

        const product = await productRepository.findOne({
          where: { id: dto.idProduct, idCompany },
        });
        if (!product) {
          throw new NotFoundException(
            this.i18n.translate('translate.product_not_found', {
              args: { id: dto.idProduct },
            }),
          );
        }

        if (product.isPerishable && !expirationIso) {
          throw new BadRequestException(
            `El producto "${product.name}" es perecedero y requiere fecha de caducidad.`,
          );
        }

        if (expirationIso && expirationIso <= entryIso) {
          throw new BadRequestException(
            this.i18n.translate('translate.lot_invalid_expiration_date'),
          );
        }

        const lotCode = dto.lotCode.trim().toUpperCase();
        const existingLot = await lotRepository.findOne({
          where: { idCompany, lotCode },
        });
        if (existingLot) {
          throw new ConflictException(
            this.i18n.translate('translate.lot_code_already_exists', {
              args: { lotCode },
            }),
          );
        }

        const requestedQty = Math.trunc(dto.initialQuantity);
        let initialQuantity = requestedQty;
        let presentationNote = '';

        if (dto.idProductUnit) {
          const productUnit = await productUnitRepository.findOne({
            where: {
              id: dto.idProductUnit,
              idCompany,
              idProduct: product.id,
              isActive: true,
            },
            relations: { unit: true },
          });
          if (!productUnit) {
            throw new BadRequestException(
              'La presentación seleccionada no pertenece al producto o no está activa.',
            );
          }
          if (!productUnit.isPurchaseUnit) {
            throw new BadRequestException(
              `La presentación "${productUnit.name}" no está habilitada para ingresos de lote.`,
            );
          }
          initialQuantity = requestedQty * productUnit.conversionFactor;
          presentationNote = ` (${requestedQty} × ${productUnit.name} = ${initialQuantity} uds base)`;
        }

        const unitCost = new BigNumber(dto.unitCost).toFixed(2);
        const basePrice = new BigNumber(dto.basePrice).toFixed(2);

        const createdLot = lotRepository.create({
          idCompany,
          idProduct: product.id,
          supplierName: dto.supplierName.trim(),
          lotCode,
          initialQuantity,
          currentStock: initialQuantity,
          unitCost,
          basePrice,
          entryDate: entryIso,
          expirationDate: expirationIso,
          isBlocked: false,
        });
        const savedLot = await lotRepository.save(createdLot);

        const entryMovement = movementRepository.create({
          operationId: randomUUID(),
          idCompany,
          idLot: savedLot.id,
          idUser,
          movementType: 'ENTRY',
          quantity: initialQuantity,
          stockQuantityBefore: 0,
          stockQuantityAfter: initialQuantity,
          appliedUnitPrice: unitCost,
          notes: `Ingreso de lote ${lotCode} (${product.name})${presentationNote}`,
          movementDate: new Date(),
        });
        await movementRepository.save(entryMovement);

        return lotRepository.findOneOrFail({
          where: { id: savedLot.id },
          relations: {
            product: true,
            liquidationOffer: true,
          },
        });
      },
    );
  }

  async findAll(idCompany: string, paginationDto: PaginationDto) {
    const {
      page = 1,
      limit = 10,
      search,
      sortField = 'expirationDate',
      sortOrder = 'ASC',
      where,
    } = paginationDto;

    const queryBuilder = this.inventoryLotRepository
      .createQueryBuilder('lot')
      .leftJoinAndSelect('lot.product', 'product')
      .leftJoinAndSelect('lot.liquidationOffer', 'liquidationOffer')
      .where('lot.idCompany = :idCompany', { idCompany });

    if (search) {
      queryBuilder.andWhere(
        `(lot.lotCode ILIKE :search OR lot.supplierName ILIKE :search OR product.name ILIKE :search OR product.code ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    applyWhitelistedWhere(queryBuilder, where, {
      idProduct: 'lot.idProduct',
      isBlocked: 'lot.isBlocked',
      lotCode: 'lot.lotCode',
      supplierName: 'lot.supplierName',
    });

    const allowedSorts: Record<string, string> = {
      expirationDate: 'lot.expirationDate',
      entryDate: 'lot.entryDate',
      lotCode: 'lot.lotCode',
      currentStock: 'lot.currentStock',
      isBlocked: 'lot.isBlocked',
      createdAt: 'lot.createdAt',
    };
    queryBuilder.orderBy(
      allowedSorts[sortField] || 'lot.expirationDate',
      sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC',
    );
    queryBuilder.skip((page - 1) * limit).take(limit);
    const [data, total] = await queryBuilder.getManyAndCount();
    return { data, total, page, limit };
  }

  async findOne(idCompany: string, id: string): Promise<InventoryLotSchema> {
    const entity = await this.inventoryLotRepository.findOne({
      where: { id, idCompany },
      relations: {
        product: true,
        liquidationOffer: true,
        movements: { user: true },
      },
    });
    if (!entity) {
      throw new NotFoundException(
        this.i18n.translate('translate.lot_not_found', { args: { id } }),
      );
    }
    return entity;
  }

  async update(
    idCompany: string,
    id: string,
    dto: UpdateInventoryLotDto,
  ): Promise<InventoryLotSchema> {
    const current = await this.findOne(idCompany, id);
    if (dto.expirationDate !== undefined) {
      const nextExp = dto.expirationDate
        ? dto.expirationDate.slice(0, 10)
        : null;
      if (current.product?.isPerishable && !nextExp) {
        throw new BadRequestException(
          'Los lotes de productos perecederos requieren fecha de caducidad.',
        );
      }
      if (nextExp && nextExp <= current.entryDate.slice(0, 10)) {
        throw new BadRequestException(
          this.i18n.translate('translate.lot_invalid_expiration_date'),
        );
      }
      current.expirationDate = nextExp;
    }
    if (dto.supplierName) {
      current.supplierName = dto.supplierName.trim();
    }
    if (dto.unitCost !== undefined) {
      current.unitCost = new BigNumber(dto.unitCost).toFixed(2);
    }
    if (dto.basePrice !== undefined) {
      current.basePrice = new BigNumber(dto.basePrice).toFixed(2);
    }
    await this.inventoryLotRepository.save(current);
    return this.findOne(idCompany, id);
  }

  async blockExpiredLot(
    idCompany: string,
    idUser: string,
    id: string,
  ): Promise<InventoryLotSchema> {
    return this.inventoryLotRepository.manager.transaction(
      async (manager: EntityManager): Promise<InventoryLotSchema> => {
        const lotRepo = manager.getRepository(InventoryLotSchema);
        const movementRepo = manager.getRepository(InventoryMovementSchema);
        const offerRepo = manager.getRepository(LiquidationOfferSchema);

        const lot = await lotRepo.findOne({
          where: { id, idCompany },
          relations: { product: true },
          lock: { mode: 'pessimistic_write' },
        });
        if (!lot) {
          throw new NotFoundException(
            this.i18n.translate('translate.lot_not_found', { args: { id } }),
          );
        }
        if (lot.isBlocked) {
          throw new BadRequestException(
            `El lote ${lot.lotCode} ya se encuentra bloqueado.`,
          );
        }

        const wasteUnits = lot.currentStock;
        lot.isBlocked = true;
        lot.currentStock = 0;
        await lotRepo.save(lot);

        const existingOffer = await offerRepo.findOne({
          where: { idLot: lot.id },
        });
        if (existingOffer && existingOffer.isActive) {
          existingOffer.isActive = false;
          existingOffer.unitsAtRisk = 0;
          await offerRepo.save(existingOffer);
        }

        if (wasteUnits > 0) {
          const wasteMovement = movementRepo.create({
            operationId: randomUUID(),
            idCompany,
            idLot: lot.id,
            idUser,
            movementType: 'EXPIRED_LOSS',
            quantity: wasteUnits,
            stockQuantityBefore: wasteUnits,
            stockQuantityAfter: 0,
            appliedUnitPrice: new BigNumber(lot.unitCost).toFixed(2),
            notes: lot.expirationDate
              ? `Bloqueo manual de lote vencido (${lot.expirationDate})`
              : `Bloqueo manual de lote (${lot.lotCode})`,
            movementDate: new Date(),
          });
          await movementRepo.save(wasteMovement);
        }

        return lotRepo.findOneOrFail({
          where: { id: lot.id },
          relations: { product: true, liquidationOffer: true },
        });
      },
    );
  }
}
