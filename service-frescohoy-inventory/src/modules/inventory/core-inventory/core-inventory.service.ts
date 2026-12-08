import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import BigNumber from 'bignumber.js';
import { randomUUID } from 'crypto';
import { I18nService } from 'nestjs-i18n';
import { EntityManager, In, Repository } from 'typeorm';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import type {
  MovementType,
  UrgencySemaphore,
} from '../../../common/types/inventory.types';
import { CompanySchema } from '../../auth/schemas/company.schema';
import { InventoryLotSchema } from '../inventory-lots/schemas/inventory-lot.schema';
import { InventoryMovementSchema } from '../inventory-movements/schemas/inventory-movement.schema';
import { LiquidationOfferSchema } from './schemas/liquidation-offer.schema';
import { ProductUnitSchema } from '../product-units/schemas/product-unit.schema';
import { applyWhitelistedWhere } from '../../../common/validators/query-filter.helper';
import { DispatchFirstExpiringDto } from './dto/dispatch-first-expiring.dto';
import { MonitorQueryDto } from './dto/filter-monitor.dto';
import { PublishOfferDto } from './dto/publish-offer.dto';
import { RescueOfferDto } from './dto/rescue-offer.dto';
import { RunAuditDto } from './dto/run-audit.dto';
import { UpdatePickupWindowDto } from './dto/update-pickup-window.dto';

export type MonitorSummaryItemDto = {
  id: number;
  title: string;
  count: number | string;
  description: string;
};

export type AuditDetailItem = {
  idLot: string;
  lotCode: string;
  productName: string;
  action:
    'BLOCKED_EXPIRED' | 'LIQUIDATION_ACTIVATED' | 'LIQUIDATION_MAINTAINED';
  daysRemaining: number;
  currentStock: number;
  dailyVelocity: string;
  projectedSales: string;
  discountPercentage: number;
  offerPrice: string | null;
};

export type AuditResultDto = {
  auditDate: string;
  expiredLotsBlocked: number;
  totalWasteUnits: number;
  totalWasteValue: string;
  offersActivatedOrUpdated: number;
  offersDeactivated: number;
  totalUnitsAtRisk: number;
  details: AuditDetailItem[];
};

export type DispatchBreakdownItem = {
  idLot: string;
  lotCode: string;
  expirationDate: string | null;
  quantityDeducted: number;
  basePrice: string;
  appliedPrice: string;
  subtotal: string;
  savedAmount: string;
  movementType: MovementType;
  stockBefore: number;
  stockAfter: number;
  lotBlockedAfter: boolean;
  offerActiveAfter: boolean;
};

export type DispatchResultDto = {
  operationId: string;
  idProduct: string;
  productCode: string;
  productName: string;
  unitMeasure: string;
  requestedQuantity: number;
  totalAmount: string;
  normalTotalAmount: string;
  savedAmount: string;
  executedAt: string;
  breakdown: DispatchBreakdownItem[];
};

@Injectable()
export class CoreInventoryService {
  private readonly logger = new Logger(CoreInventoryService.name);

  constructor(
    @InjectRepository(InventoryLotSchema)
    private readonly lotRepository: Repository<InventoryLotSchema>,
    @InjectRepository(InventoryMovementSchema)
    private readonly movementRepository: Repository<InventoryMovementSchema>,
    @InjectRepository(LiquidationOfferSchema)
    private readonly offerRepository: Repository<LiquidationOfferSchema>,
    private readonly i18n: I18nService,
  ) {}

  async auditExpiringStock(
    idCompany: string,
    idUser: string,
    dto: RunAuditDto,
  ): Promise<AuditResultDto> {
    const referenceDate = this.normalizeReferenceDate(dto.referenceDate);
    const todayIso = this.toIsoDate(referenceDate);

    return this.lotRepository.manager.transaction(
      async (manager: EntityManager): Promise<AuditResultDto> => {
        const lotRepo = manager.getRepository(InventoryLotSchema);
        const movementRepo = manager.getRepository(InventoryMovementSchema);
        const offerRepo = manager.getRepository(LiquidationOfferSchema);
        const companyRepo = manager.getRepository(CompanySchema);

        const company = await companyRepo.findOne({ where: { id: idCompany } });

        const candidateLots = await lotRepo
          .createQueryBuilder('lot')
          .innerJoinAndSelect('lot.product', 'product')
          .setLock('pessimistic_write', undefined, ['lot'])
          .where('lot.idCompany = :idCompany', { idCompany })
          .andWhere('lot.isBlocked = false')
          .andWhere('lot.currentStock > 0')
          .orderBy('lot.expirationDate', 'ASC')
          .getMany();

        const offerMap = await this.loadOffersByLotIds(
          offerRepo,
          candidateLots.map((lot) => lot.id),
        );

        const velocityMap = await this.getProductDailyVelocityMap(
          manager,
          idCompany,
          referenceDate,
        );

        let expiredLotsBlocked = 0;
        let totalWasteUnits = 0;
        let totalWasteValue = new BigNumber(0);
        let offersActivatedOrUpdated = 0;
        let offersDeactivated = 0;
        let totalUnitsAtRisk = 0;
        const details: AuditDetailItem[] = [];

        for (const lot of candidateLots) {
          if (!lot.expirationDate) {
            continue;
          }
          const existingOffer = offerMap.get(lot.id) ?? null;
          const daysRemaining = this.calculateDaysRemaining(
            lot.expirationDate,
            todayIso,
          );

          if (daysRemaining <= 0) {
            const wasteUnits = lot.currentStock;
            const unitCost = new BigNumber(lot.unitCost);
            const wasteValue = new BigNumber(wasteUnits).times(unitCost);

            lot.isBlocked = true;
            lot.currentStock = 0;
            await lotRepo.save(lot);

            const wasteMovement = movementRepo.create({
              operationId: randomUUID(),
              idCompany,
              idLot: lot.id,
              idUser,
              movementType: 'EXPIRED_LOSS',
              quantity: wasteUnits,
              stockQuantityBefore: wasteUnits,
              stockQuantityAfter: 0,
              appliedUnitPrice: unitCost.toFixed(2),
              notes: `Baja automática por caducidad (${lot.expirationDate})`,
              movementDate: new Date(),
            });
            await movementRepo.save(wasteMovement);

            if (existingOffer && existingOffer.isActive) {
              existingOffer.isActive = false;
              existingOffer.unitsAtRisk = 0;
              await offerRepo.save(existingOffer);
              offersDeactivated++;
            }

            expiredLotsBlocked++;
            totalWasteUnits += wasteUnits;
            totalWasteValue = totalWasteValue.plus(wasteValue);

            details.push({
              idLot: lot.id,
              lotCode: lot.lotCode,
              productName: lot.product?.name || lot.lotCode,
              action: 'BLOCKED_EXPIRED',
              daysRemaining,
              currentStock: 0,
              dailyVelocity: (
                velocityMap.get(lot.idProduct) ?? new BigNumber(0)
              ).toFixed(2),
              projectedSales: '0.00',
              discountPercentage: 0,
              offerPrice: null,
            });
            continue;
          }

          const dailyVelocity =
            velocityMap.get(lot.idProduct) ?? new BigNumber(0);
          const projectedSales = dailyVelocity
            .times(daysRemaining)
            .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
          const tierDiscount = this.resolveDiscountPercentage(daysRemaining);
          const alreadyActiveOffer = existingOffer?.isActive === true;
          const hasSurplusRisk =
            tierDiscount > 0 &&
            new BigNumber(lot.currentStock).isGreaterThan(projectedSales);

          if (hasSurplusRisk || alreadyActiveOffer) {
            const discountPercentage =
              tierDiscount > 0
                ? tierDiscount
                : existingOffer?.discountPercentage || 30;
            const basePrice = new BigNumber(lot.basePrice);
            const discountFactor = new BigNumber(100)
              .minus(discountPercentage)
              .dividedBy(100);
            const offerPrice = basePrice
              .times(discountFactor)
              .decimalPlaces(2, BigNumber.ROUND_HALF_UP);

            const surplusUnits = new BigNumber(lot.currentStock).minus(
              projectedSales,
            );
            const calculatedRisk = surplusUnits.gt(0)
              ? Math.min(lot.currentStock, Math.ceil(surplusUnits.toNumber()))
              : lot.currentStock;
            const unitsAtRisk = Math.max(1, calculatedRisk);

            const defaultWindow = this.buildPickupScheduleWindow(
              referenceDate,
              company?.defaultPickupStart,
              company?.defaultPickupEnd,
            );

            let offerToSave: LiquidationOfferSchema;
            if (!existingOffer) {
              offerToSave = offerRepo.create({
                idCompany,
                idLot: lot.id,
                discountPercentage,
                offerPrice: offerPrice.toFixed(2),
                unitsAtRisk,
                pickupStartTime: defaultWindow.pickupStartTime,
                pickupEndTime: defaultWindow.pickupEndTime,
                isScheduleCustomized: false,
                isActive: true,
              });
            } else {
              existingOffer.discountPercentage = discountPercentage;
              existingOffer.offerPrice = offerPrice.toFixed(2);
              existingOffer.unitsAtRisk = unitsAtRisk;
              existingOffer.isActive = true;
              if (!existingOffer.isScheduleCustomized) {
                existingOffer.pickupStartTime = defaultWindow.pickupStartTime;
                existingOffer.pickupEndTime = defaultWindow.pickupEndTime;
              }
              offerToSave = existingOffer;
            }
            await offerRepo.save(offerToSave);

            offersActivatedOrUpdated++;
            totalUnitsAtRisk += unitsAtRisk;

            details.push({
              idLot: lot.id,
              lotCode: lot.lotCode,
              productName: lot.product?.name || lot.lotCode,
              action: alreadyActiveOffer
                ? 'LIQUIDATION_MAINTAINED'
                : 'LIQUIDATION_ACTIVATED',
              daysRemaining,
              currentStock: lot.currentStock,
              dailyVelocity: dailyVelocity.toFixed(2),
              projectedSales: projectedSales.toFixed(2),
              discountPercentage,
              offerPrice: offerPrice.toFixed(2),
            });
          }
        }

        this.logger.log(
          `Audit completed for company=${idCompany}: blocked=${expiredLotsBlocked}, offers=${offersActivatedOrUpdated}`,
        );

        return {
          auditDate: todayIso,
          expiredLotsBlocked,
          totalWasteUnits,
          totalWasteValue: totalWasteValue
            .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
            .toFixed(2),
          offersActivatedOrUpdated,
          offersDeactivated,
          totalUnitsAtRisk,
          details,
        };
      },
    );
  }

  async dispatchFirstExpiring(
    idCompany: string,
    idUser: string,
    dto: DispatchFirstExpiringDto,
  ): Promise<DispatchResultDto> {
    const rawRequestedQuantity = Math.trunc(dto.requestedQuantity);
    if (rawRequestedQuantity <= 0) {
      throw new BadRequestException(
        'La cantidad solicitada debe ser mayor a cero.',
      );
    }

    const referenceDate = this.normalizeReferenceDate(dto.referenceDate);
    const todayIso = this.toIsoDate(referenceDate);

    return this.lotRepository.manager.transaction(
      async (manager: EntityManager): Promise<DispatchResultDto> => {
        const lotRepo = manager.getRepository(InventoryLotSchema);
        const movementRepo = manager.getRepository(InventoryMovementSchema);
        const offerRepo = manager.getRepository(LiquidationOfferSchema);
        const productUnitRepo = manager.getRepository(ProductUnitSchema);

        let requestedQuantity = rawRequestedQuantity;
        let presentationSuffix = '';

        if (dto.idProductUnit) {
          const productUnit = await productUnitRepo.findOne({
            where: {
              id: dto.idProductUnit,
              idCompany,
              idProduct: dto.idProduct,
              isActive: true,
            },
          });
          if (!productUnit) {
            throw new BadRequestException(
              'La presentación seleccionada no pertenece al producto o no está activa.',
            );
          }
          if (!productUnit.isSaleUnit) {
            throw new BadRequestException(
              `La presentación "${productUnit.name}" no está habilitada para despacho/venta.`,
            );
          }
          requestedQuantity =
            rawRequestedQuantity * productUnit.conversionFactor;
          presentationSuffix = ` · ${rawRequestedQuantity} × ${productUnit.name} (${requestedQuantity} uds base)`;
        }

        const eligibleLots = await lotRepo
          .createQueryBuilder('lot')
          .innerJoinAndSelect('lot.product', 'product')
          .setLock('pessimistic_write', undefined, ['lot'])
          .where('lot.idCompany = :idCompany', { idCompany })
          .andWhere('lot.idProduct = :idProduct', { idProduct: dto.idProduct })
          .andWhere('lot.isBlocked = false')
          .andWhere('lot.currentStock > 0')
          .andWhere(
            '(lot.expirationDate IS NULL OR lot.expirationDate > :todayIso)',
            { todayIso },
          )
          .orderBy('lot.expirationDate', 'ASC', 'NULLS LAST')
          .addOrderBy('lot.entryDate', 'ASC')
          .addOrderBy('lot.id', 'ASC')
          .getMany();

        const offerMap = await this.loadOffersByLotIds(
          offerRepo,
          eligibleLots.map((lot) => lot.id),
        );

        const totalAvailable = eligibleLots.reduce(
          (acc, item) => acc + item.currentStock,
          0,
        );

        if (totalAvailable < requestedQuantity) {
          throw new BadRequestException(
            this.i18n.translate('translate.insufficient_fefo_stock', {
              args: {
                available: String(totalAvailable),
                required: String(requestedQuantity),
              },
            }),
          );
        }

        const operationId = randomUUID();
        let remaining = requestedQuantity;
        let totalAmount = new BigNumber(0);
        let normalTotalAmount = new BigNumber(0);
        const breakdown: DispatchBreakdownItem[] = [];

        for (const lot of eligibleLots) {
          if (remaining <= 0) {
            break;
          }

          const stockBefore = lot.currentStock;
          const deductQty = Math.min(stockBefore, remaining);
          const stockAfter = stockBefore - deductQty;
          const offer = offerMap.get(lot.id) ?? null;
          const hasActiveOffer = offer?.isActive === true;

          const basePrice = new BigNumber(lot.basePrice);
          const appliedPrice = hasActiveOffer
            ? new BigNumber(offer.offerPrice)
            : basePrice;
          const movementType: MovementType = hasActiveOffer
            ? 'RESCUE_SALE'
            : 'FEFO_SALE';

          const subtotal = appliedPrice
            .times(deductQty)
            .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
          const normalSubtotal = basePrice
            .times(deductQty)
            .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
          const savedAmount = BigNumber.max(
            normalSubtotal.minus(subtotal),
            0,
          ).decimalPlaces(2, BigNumber.ROUND_HALF_UP);

          lot.currentStock = stockAfter;
          await lotRepo.save(lot);

          let offerActiveAfter = false;
          if (offer) {
            const nextUnitsAtRisk = Math.min(
              stockAfter,
              Math.max(0, offer.unitsAtRisk - deductQty),
            );
            offer.unitsAtRisk = nextUnitsAtRisk;
            if (stockAfter === 0 || nextUnitsAtRisk === 0) {
              offer.isActive = false;
            } else if (offer.isActive) {
              offerActiveAfter = true;
            }
            await offerRepo.save(offer);
          }

          const movement = movementRepo.create({
            operationId,
            idCompany,
            idLot: lot.id,
            idUser,
            movementType,
            quantity: deductQty,
            stockQuantityBefore: stockBefore,
            stockQuantityAfter: stockAfter,
            appliedUnitPrice: appliedPrice.toFixed(2),
            notes: dto.notes
              ? `${dto.notes}${presentationSuffix}`
              : `Despacho automático (${operationId.slice(0, 8).toUpperCase()})${presentationSuffix}`,
            movementDate: new Date(),
          });
          await movementRepo.save(movement);

          totalAmount = totalAmount.plus(subtotal);
          normalTotalAmount = normalTotalAmount.plus(normalSubtotal);
          remaining -= deductQty;

          breakdown.push({
            idLot: lot.id,
            lotCode: lot.lotCode,
            expirationDate: lot.expirationDate,
            quantityDeducted: deductQty,
            basePrice: basePrice.toFixed(2),
            appliedPrice: appliedPrice.toFixed(2),
            subtotal: subtotal.toFixed(2),
            savedAmount: savedAmount.toFixed(2),
            movementType,
            stockBefore,
            stockAfter,
            lotBlockedAfter: lot.isBlocked,
            offerActiveAfter,
          });
        }

        const firstProduct = eligibleLots[0].product;
        const totalSaved = BigNumber.max(
          normalTotalAmount.minus(totalAmount),
          0,
        ).decimalPlaces(2, BigNumber.ROUND_HALF_UP);

        this.logger.log(
          `FEFO dispatch ${operationId}: product=${firstProduct.code}, qty=${requestedQuantity}, lots=${breakdown.length}`,
        );

        return {
          operationId,
          idProduct: firstProduct.id,
          productCode: firstProduct.code,
          productName: firstProduct.name,
          unitMeasure: firstProduct.unitMeasure,
          requestedQuantity,
          totalAmount: totalAmount.toFixed(2),
          normalTotalAmount: normalTotalAmount.toFixed(2),
          savedAmount: totalSaved.toFixed(2),
          executedAt: new Date().toISOString(),
          breakdown,
        };
      },
    );
  }

  async rescueMarketplaceOffer(
    idOffer: string,
    dto: RescueOfferDto,
    actorUserId: string,
  ): Promise<DispatchResultDto> {
    const requestedQty = Math.trunc(dto.quantity);
    if (requestedQty <= 0) {
      throw new BadRequestException(
        'La cantidad de rescate debe ser mayor a cero.',
      );
    }

    const todayIso = this.toIsoDate(new Date());

    return this.offerRepository.manager.transaction(
      async (manager: EntityManager): Promise<DispatchResultDto> => {
        const offerRepo = manager.getRepository(LiquidationOfferSchema);
        const lotRepo = manager.getRepository(InventoryLotSchema);
        const movementRepo = manager.getRepository(InventoryMovementSchema);

        const offer = await offerRepo
          .createQueryBuilder('offer')
          .innerJoinAndSelect('offer.lot', 'lot')
          .innerJoinAndSelect('lot.product', 'product')
          .innerJoinAndSelect('offer.company', 'company')
          .setLock('pessimistic_write', undefined, ['offer', 'lot'])
          .where('offer.id = :idOffer', { idOffer })
          .getOne();

        if (!offer || !offer.lot) {
          throw new NotFoundException(
            this.i18n.translate('translate.offer_not_found', {
              args: { id: idOffer },
            }),
          );
        }

        const lot = offer.lot;
        if (
          !offer.isActive ||
          lot.isBlocked ||
          (lot.expirationDate !== null && lot.expirationDate <= todayIso) ||
          lot.currentStock <= 0
        ) {
          throw new BadRequestException(
            this.i18n.translate('translate.offer_not_available'),
          );
        }

        if (requestedQty > lot.currentStock) {
          throw new BadRequestException(
            this.i18n.translate('translate.offer_insufficient_stock', {
              args: {
                available: String(lot.currentStock),
                required: String(requestedQty),
              },
            }),
          );
        }

        const operationId = randomUUID();
        const stockBefore = lot.currentStock;
        const stockAfter = stockBefore - requestedQty;
        const basePrice = new BigNumber(lot.basePrice);
        const offerPrice = new BigNumber(offer.offerPrice);
        const subtotal = offerPrice
          .times(requestedQty)
          .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
        const normalSubtotal = basePrice
          .times(requestedQty)
          .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
        const savedAmount = BigNumber.max(
          normalSubtotal.minus(subtotal),
          0,
        ).decimalPlaces(2, BigNumber.ROUND_HALF_UP);

        lot.currentStock = stockAfter;
        await lotRepo.save(lot);

        const nextUnitsAtRisk = Math.min(
          stockAfter,
          Math.max(0, offer.unitsAtRisk - requestedQty),
        );
        offer.unitsAtRisk = nextUnitsAtRisk;
        if (stockAfter === 0 || nextUnitsAtRisk === 0) {
          offer.isActive = false;
        }
        await offerRepo.save(offer);

        const movement = movementRepo.create({
          operationId,
          idCompany: offer.idCompany,
          idLot: lot.id,
          idUser: actorUserId,
          movementType: 'RESCUE_SALE',
          quantity: requestedQty,
          stockQuantityBefore: stockBefore,
          stockQuantityAfter: stockAfter,
          appliedUnitPrice: offerPrice.toFixed(2),
          notes:
            dto.notes ||
            `Rescate FrescoHoy (${offer.company.tradeName} · ${lot.lotCode} -${offer.discountPercentage}%)`,
          movementDate: new Date(),
        });
        await movementRepo.save(movement);

        return {
          operationId,
          idProduct: lot.product.id,
          productCode: lot.product.code,
          productName: lot.product.name,
          unitMeasure: lot.product.unitMeasure,
          requestedQuantity: requestedQty,
          totalAmount: subtotal.toFixed(2),
          normalTotalAmount: normalSubtotal.toFixed(2),
          savedAmount: savedAmount.toFixed(2),
          executedAt: new Date().toISOString(),
          breakdown: [
            {
              idLot: lot.id,
              lotCode: lot.lotCode,
              expirationDate: lot.expirationDate,
              quantityDeducted: requestedQty,
              basePrice: basePrice.toFixed(2),
              appliedPrice: offerPrice.toFixed(2),
              subtotal: subtotal.toFixed(2),
              savedAmount: savedAmount.toFixed(2),
              movementType: 'RESCUE_SALE',
              stockBefore,
              stockAfter,
              lotBlockedAfter: lot.isBlocked,
              offerActiveAfter: offer.isActive,
            },
          ],
        };
      },
    );
  }

  async updateOfferPickupWindow(
    idCompany: string,
    idOffer: string,
    dto: UpdatePickupWindowDto,
  ): Promise<LiquidationOfferSchema> {
    const offer = await this.offerRepository.findOne({
      where: { id: idOffer },
    });
    if (!offer) {
      throw new NotFoundException(
        this.i18n.translate('translate.offer_not_found', {
          args: { id: idOffer },
        }),
      );
    }
    if (offer.idCompany !== idCompany) {
      throw new ForbiddenException(
        this.i18n.translate('translate.forbidden_company_access'),
      );
    }
    if (!offer.isActive) {
      throw new BadRequestException(
        this.i18n.translate('translate.offer_not_available'),
      );
    }

    const startTime = new Date(dto.pickupStartTime);
    const endTime = new Date(dto.pickupEndTime);
    if (
      Number.isNaN(startTime.getTime()) ||
      Number.isNaN(endTime.getTime()) ||
      endTime <= startTime
    ) {
      throw new BadRequestException(
        this.i18n.translate('translate.invalid_pickup_window'),
      );
    }

    offer.pickupStartTime = startTime;
    offer.pickupEndTime = endTime;
    offer.isScheduleCustomized = true;
    return this.offerRepository.save(offer);
  }

  async getDashboardMonitor(idCompany: string, queryDto: MonitorQueryDto) {
    const {
      page = 1,
      limit = 10,
      search,
      sortField = 'expirationDate',
      sortOrder = 'asc',
      where,
      lotState,
      idProduct,
    } = queryDto;

    const todayDate = new Date();
    const todayIso = this.toIsoDate(todayDate);
    const soonDate = new Date(todayDate.getTime());
    soonDate.setUTCDate(soonDate.getUTCDate() + 5);
    const soonIso = this.toIsoDate(soonDate);

    const queryBuilder = this.lotRepository
      .createQueryBuilder('lot')
      .innerJoinAndSelect('lot.product', 'product')
      .leftJoinAndSelect('lot.liquidationOffer', 'offer')
      .where('lot.idCompany = :idCompany', { idCompany });

    if (search) {
      queryBuilder.andWhere(
        `(lot.lotCode ILIKE :search OR lot.supplierName ILIKE :search OR product.name ILIKE :search OR product.code ILIKE :search OR product.categoryName ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    if (idProduct) {
      queryBuilder.andWhere('lot.idProduct = :idProduct', { idProduct });
    }

    if (lotState === 'BLOCKED') {
      queryBuilder.andWhere(
        '(lot.isBlocked = true OR (lot.currentStock > 0 AND lot.expirationDate IS NOT NULL AND lot.expirationDate <= :todayIso))',
        { todayIso },
      );
    } else if (lotState === 'DEPLETED') {
      queryBuilder.andWhere('lot.isBlocked = false AND lot.currentStock = 0');
    } else if (lotState === 'LIQUIDATION') {
      queryBuilder.andWhere(
        'lot.isBlocked = false AND lot.currentStock > 0 AND offer.isActive = true',
      );
    } else if (lotState === 'EXPIRING_SOON') {
      queryBuilder.andWhere(
        'lot.isBlocked = false AND lot.currentStock > 0 AND (offer.id IS NULL OR offer.isActive = false) AND lot.expirationDate IS NOT NULL AND lot.expirationDate > :todayIso AND lot.expirationDate <= :soonIso',
        { todayIso, soonIso },
      );
    } else if (lotState === 'ACTIVE') {
      queryBuilder.andWhere(
        'lot.isBlocked = false AND lot.currentStock > 0 AND (offer.id IS NULL OR offer.isActive = false) AND (lot.expirationDate IS NULL OR lot.expirationDate > :soonIso)',
        { soonIso },
      );
    }

    applyWhitelistedWhere(queryBuilder, where, {
      idProduct: 'lot.idProduct',
      isBlocked: 'lot.isBlocked',
      lotCode: 'lot.lotCode',
      supplierName: 'lot.supplierName',
      categoryName: 'product.categoryName',
    });

    const allowedSortFields: Record<string, string> = {
      expirationDate: 'lot.expirationDate',
      entryDate: 'lot.entryDate',
      currentStock: 'lot.currentStock',
      lotCode: 'lot.lotCode',
      isBlocked: 'lot.isBlocked',
      createdAt: 'lot.createdAt',
    };
    const resolvedSortColumn =
      allowedSortFields[sortField] || 'lot.expirationDate';
    queryBuilder.orderBy(
      resolvedSortColumn,
      sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC',
    );

    queryBuilder.skip((page - 1) * limit).take(limit);
    const [lots, total] = await queryBuilder.getManyAndCount();

    const velocityMap = await this.getProductDailyVelocityMap(
      this.lotRepository.manager,
      idCompany,
      new Date(),
    );

    const data = lots.map((lot) => {
      const daysRemaining = lot.expirationDate
        ? this.calculateDaysRemaining(lot.expirationDate, todayIso)
        : null;
      const dailyVelocity = velocityMap.get(lot.idProduct) ?? new BigNumber(0);
      const effectiveDays =
        daysRemaining !== null ? Math.max(daysRemaining, 0) : 0;
      const projectedSales = dailyVelocity
        .times(effectiveDays)
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
      const unitsAtRisk =
        lot.liquidationOffer && lot.liquidationOffer.isActive
          ? lot.liquidationOffer.unitsAtRisk
          : daysRemaining !== null &&
              daysRemaining > 0 &&
              daysRemaining <= 5 &&
              new BigNumber(lot.currentStock).gt(projectedSales)
            ? Math.max(
                0,
                Math.ceil(
                  new BigNumber(lot.currentStock)
                    .minus(projectedSales)
                    .toNumber(),
                ),
              )
            : 0;

      let urgencySemaphore: UrgencySemaphore = 'GREEN';
      if (lot.isBlocked || (daysRemaining !== null && daysRemaining <= 0)) {
        urgencySemaphore = 'EXPIRED';
      } else if (daysRemaining !== null && daysRemaining <= 1) {
        urgencySemaphore = 'RED';
      } else if (daysRemaining !== null && daysRemaining <= 5) {
        urgencySemaphore = 'YELLOW';
      }

      const derivedState =
        lot.isBlocked ||
        (daysRemaining !== null && daysRemaining <= 0 && lot.currentStock > 0)
          ? 'BLOCKED'
          : lot.currentStock === 0
            ? 'DEPLETED'
            : lot.liquidationOffer?.isActive
              ? 'LIQUIDATION'
              : daysRemaining !== null && daysRemaining <= 5
                ? 'EXPIRING_SOON'
                : 'ACTIVE';

      return {
        ...lot,
        daysRemaining,
        dailyVelocity: dailyVelocity.toFixed(2),
        projectedSales: projectedSales.toFixed(2),
        estimatedUnitsAtRisk: unitsAtRisk,
        urgencySemaphore,
        derivedState,
      };
    });

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async getSummary(idCompany: string): Promise<MonitorSummaryItemDto[]> {
    const kpis = await this.computeDashboardKpis(idCompany);
    return [
      {
        id: 1,
        title: 'LOTES ACTIVOS',
        count: kpis.activeLotsCount,
        description: `${kpis.blockedLotsCount} bloque(s) por merma`,
      },
      {
        id: 2,
        title: 'UNIDADES EN RIESGO',
        count: kpis.unitsAtRiskCount,
        description: `${kpis.activeOffersCount} oferta(s) publicadas`,
      },
      {
        id: 3,
        title: 'INGRESOS RESCATADOS',
        count: `$${kpis.rescuedRevenueAmount}`,
        description: 'Ventas acumuladas FrescoHoy',
      },
      {
        id: 4,
        title: 'MERMA BLOQUEADA',
        count: `${kpis.blockedWasteUnits} uds`,
        description: `Pérdida valorada $${kpis.blockedWasteAmount}`,
      },
    ];
  }

  async getCompanyOffers(idCompany: string, paginationDto: PaginationDto) {
    const {
      page = 1,
      limit = 10,
      search,
      sortField = 'createdAt',
      sortOrder = 'desc',
      where,
    } = paginationDto;

    const todayIso = this.toIsoDate(new Date());

    const queryBuilder = this.offerRepository
      .createQueryBuilder('offer')
      .innerJoinAndSelect('offer.lot', 'lot')
      .innerJoinAndSelect('lot.product', 'product')
      .where('offer.idCompany = :idCompany', { idCompany });

    if (search) {
      queryBuilder.andWhere(
        `(lot.lotCode ILIKE :search OR product.name ILIKE :search OR product.code ILIKE :search OR product.categoryName ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    applyWhitelistedWhere(queryBuilder, where, {
      isActive: 'offer.isActive',
      discountPercentage: 'offer.discountPercentage',
      idLot: 'offer.idLot',
    });

    const allowedSorts: Record<string, string> = {
      createdAt: 'offer.createdAt',
      discountPercentage: 'offer.discountPercentage',
      offerPrice: 'offer.offerPrice',
      isActive: 'offer.isActive',
      expirationDate: 'lot.expirationDate',
    };
    const sortColumn = allowedSorts[sortField] || 'offer.isActive';
    queryBuilder
      .orderBy(sortColumn, sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC')
      .addOrderBy('lot.expirationDate', 'ASC', 'NULLS LAST');

    queryBuilder.skip((page - 1) * limit).take(limit);
    const [offers, total] = await queryBuilder.getManyAndCount();

    const data = offers.map((offer) => ({
      ...offer,
      daysRemaining: offer.lot.expirationDate
        ? this.calculateDaysRemaining(offer.lot.expirationDate, todayIso)
        : null,
    }));

    return { data, total, page, limit };
  }

  async getCompanyOffersSummary(
    idCompany: string,
  ): Promise<MonitorSummaryItemDto[]> {
    const todayIso = this.toIsoDate(new Date());

    const offerStats = await this.offerRepository
      .createQueryBuilder('offer')
      .innerJoin('offer.lot', 'lot')
      .select(
        `COUNT(offer.id) FILTER (WHERE offer."isActive" = true AND lot."isBlocked" = false AND lot."currentStock" > 0 AND (lot."expirationDate" IS NULL OR lot."expirationDate" > :todayIso))`,
        'activeCount',
      )
      .addSelect(
        `COUNT(offer.id) FILTER (WHERE offer."isActive" = false)`,
        'pausedCount',
      )
      .addSelect(
        `COALESCE(SUM(LEAST(offer."unitsAtRisk", lot."currentStock")) FILTER (WHERE offer."isActive" = true AND lot."isBlocked" = false AND lot."currentStock" > 0 AND (lot."expirationDate" IS NULL OR lot."expirationDate" > :todayIso)), 0)`,
        'publishedUnits',
      )
      .where('offer.idCompany = :idCompany', { idCompany, todayIso })
      .getRawOne<{
        activeCount: string;
        pausedCount: string;
        publishedUnits: string;
      }>();

    const salesStats = await this.movementRepository
      .createQueryBuilder('movement')
      .select(
        `COALESCE(SUM(movement.quantity * movement."appliedUnitPrice"), 0)`,
        'salesRevenue',
      )
      .addSelect(`COALESCE(SUM(movement.quantity), 0)`, 'soldUnits')
      .where('movement.idCompany = :idCompany', { idCompany })
      .andWhere('movement.movementType = :movementType', {
        movementType: 'RESCUE_SALE',
      })
      .getRawOne<{ salesRevenue: string; soldUnits: string }>();

    const revenue = new BigNumber(salesStats?.salesRevenue ?? 0)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toFixed(2);

    return [
      {
        id: 1,
        title: 'OFERTAS PUBLICADAS',
        count: Number(offerStats?.activeCount ?? 0),
        description: `${Number(offerStats?.pausedCount ?? 0)} oferta(s) pausadas`,
      },
      {
        id: 2,
        title: 'UNIDADES EN OFERTA',
        count: Number(offerStats?.publishedUnits ?? 0),
        description: 'Disponibles en tienda para clientes',
      },
      {
        id: 3,
        title: 'VENTAS EN OFERTA',
        count: `$${revenue}`,
        description: `${Number(salesStats?.soldUnits ?? 0)} unidad(es) vendidas`,
      },
    ];
  }

  async publishCompanyOffer(
    idCompany: string,
    dto: PublishOfferDto,
  ): Promise<LiquidationOfferSchema> {
    const todayIso = this.toIsoDate(new Date());

    return this.offerRepository.manager.transaction(
      async (manager: EntityManager): Promise<LiquidationOfferSchema> => {
        const lotRepo = manager.getRepository(InventoryLotSchema);
        const offerRepo = manager.getRepository(LiquidationOfferSchema);
        const companyRepo = manager.getRepository(CompanySchema);

        const lot = await lotRepo
          .createQueryBuilder('lot')
          .innerJoinAndSelect('lot.product', 'product')
          .setLock('pessimistic_write', undefined, ['lot'])
          .where('lot.id = :idLot', { idLot: dto.idLot })
          .andWhere('lot.idCompany = :idCompany', { idCompany })
          .getOne();
        if (!lot) {
          throw new NotFoundException(
            this.i18n.translate('translate.lot_not_found', {
              args: { id: dto.idLot },
            }),
          );
        }
        if (lot.isBlocked || lot.currentStock <= 0) {
          throw new BadRequestException(
            'El lote debe estar activo y tener existencias disponibles para publicarse en oferta.',
          );
        }
        if (lot.expirationDate && lot.expirationDate <= todayIso) {
          throw new BadRequestException(
            'No se puede publicar un lote vencido. Debes bloquearlo por vencimiento.',
          );
        }

        const company = await companyRepo.findOne({ where: { id: idCompany } });
        const discountPercentage = Math.trunc(Number(dto.discountPercentage));
        const basePrice = new BigNumber(lot.basePrice);
        const offerPrice = basePrice
          .times(new BigNumber(100).minus(discountPercentage).dividedBy(100))
          .decimalPlaces(2, BigNumber.ROUND_HALF_UP);

        const unitsAtRisk = Math.min(
          lot.currentStock,
          Math.max(1, Math.trunc(Number(dto.unitsAtRisk ?? lot.currentStock))),
        );

        let pickupStartTime: Date;
        let pickupEndTime: Date;
        let isScheduleCustomized = false;

        if (dto.pickupStartTime && dto.pickupEndTime) {
          pickupStartTime = new Date(dto.pickupStartTime);
          pickupEndTime = new Date(dto.pickupEndTime);
          if (
            Number.isNaN(pickupStartTime.getTime()) ||
            Number.isNaN(pickupEndTime.getTime()) ||
            pickupEndTime <= pickupStartTime
          ) {
            throw new BadRequestException(
              this.i18n.translate('translate.invalid_pickup_window'),
            );
          }
          isScheduleCustomized = true;
        } else {
          const defaultWindow = this.buildPickupScheduleWindow(
            new Date(),
            company?.defaultPickupStart,
            company?.defaultPickupEnd,
          );
          pickupStartTime = defaultWindow.pickupStartTime;
          pickupEndTime = defaultWindow.pickupEndTime;
        }

        const existingOffer = await offerRepo.findOne({
          where: { idLot: lot.id },
        });

        let saved: LiquidationOfferSchema;
        if (existingOffer) {
          existingOffer.discountPercentage = discountPercentage;
          existingOffer.offerPrice = offerPrice.toFixed(2);
          existingOffer.unitsAtRisk = unitsAtRisk;
          existingOffer.pickupStartTime = pickupStartTime;
          existingOffer.pickupEndTime = pickupEndTime;
          existingOffer.isScheduleCustomized = isScheduleCustomized;
          existingOffer.isActive = true;
          saved = await offerRepo.save(existingOffer);
        } else {
          const created = offerRepo.create({
            idCompany,
            idLot: lot.id,
            discountPercentage,
            offerPrice: offerPrice.toFixed(2),
            unitsAtRisk,
            pickupStartTime,
            pickupEndTime,
            isScheduleCustomized,
            isActive: true,
          });
          saved = await offerRepo.save(created);
        }

        return offerRepo.findOneOrFail({
          where: { id: saved.id },
          relations: { lot: { product: true } },
        });
      },
    );
  }

  async changeOfferStatus(
    idCompany: string,
    idOffer: string,
    isActive: boolean,
  ): Promise<LiquidationOfferSchema> {
    const todayIso = this.toIsoDate(new Date());
    const offer = await this.offerRepository.findOne({
      where: { id: idOffer },
      relations: { lot: { product: true } },
    });
    if (!offer) {
      throw new NotFoundException(
        this.i18n.translate('translate.offer_not_found', {
          args: { id: idOffer },
        }),
      );
    }
    if (offer.idCompany !== idCompany) {
      throw new ForbiddenException(
        this.i18n.translate('translate.forbidden_company_access'),
      );
    }
    if (isActive) {
      if (offer.lot.isBlocked || offer.lot.currentStock <= 0) {
        throw new BadRequestException(
          'El lote asociado no tiene stock activo para republicar esta oferta.',
        );
      }
      if (offer.lot.expirationDate && offer.lot.expirationDate <= todayIso) {
        throw new BadRequestException(
          'No se puede activar una oferta de un lote ya vencido.',
        );
      }
      offer.unitsAtRisk = Math.min(
        Math.max(1, offer.unitsAtRisk),
        offer.lot.currentStock,
      );
    }
    offer.isActive = isActive;
    return this.offerRepository.save(offer);
  }

  async getMarketplaceOffers(paginationDto: PaginationDto) {
    const {
      page = 1,
      limit = 10,
      search,
      sortField = 'discountPercentage',
      sortOrder = 'desc',
      where,
    } = paginationDto;

    const todayIso = this.toIsoDate(new Date());

    const queryBuilder = this.offerRepository
      .createQueryBuilder('offer')
      .innerJoinAndSelect('offer.lot', 'lot')
      .innerJoinAndSelect('lot.product', 'product')
      .innerJoinAndSelect('offer.company', 'company')
      .where('offer.isActive = true')
      .andWhere('lot.isBlocked = false')
      .andWhere('lot.currentStock > 0')
      .andWhere(
        '(lot.expirationDate IS NULL OR lot.expirationDate > :todayIso)',
        { todayIso },
      )
      .andWhere('company.isActive = true');

    if (search) {
      queryBuilder.andWhere(
        `(product.name ILIKE :search OR product.categoryName ILIKE :search OR product.description ILIKE :search OR company.tradeName ILIKE :search OR lot.lotCode ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    applyWhitelistedWhere(queryBuilder, where, {
      idCompany: 'offer.idCompany',
      discountPercentage: 'offer.discountPercentage',
      categoryName: 'product.categoryName',
    });

    const allowedSorts: Record<string, string> = {
      discountPercentage: 'offer.discountPercentage',
      offerPrice: 'offer.offerPrice',
      expirationDate: 'lot.expirationDate',
    };
    const sortColumn = allowedSorts[sortField] || 'offer.discountPercentage';
    queryBuilder
      .orderBy(sortColumn, sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC')
      .addOrderBy('lot.expirationDate', 'ASC');

    queryBuilder.skip((page - 1) * limit).take(limit);
    const [offers, total] = await queryBuilder.getManyAndCount();

    const data = offers.map((offer) => ({
      ...offer,
      daysRemaining: offer.lot.expirationDate
        ? this.calculateDaysRemaining(offer.lot.expirationDate, todayIso)
        : 0,
    }));

    return {
      data,
      total,
      page,
      limit,
    };
  }

  private async computeDashboardKpis(idCompany: string) {
    const lotStats = await this.lotRepository
      .createQueryBuilder('lot')
      .select(
        `COUNT(lot.id) FILTER (WHERE lot."isBlocked" = false AND lot."currentStock" > 0)`,
        'activeLotsCount',
      )
      .addSelect(
        `COUNT(lot.id) FILTER (WHERE lot."isBlocked" = true)`,
        'blockedLotsCount',
      )
      .where('lot.idCompany = :idCompany', { idCompany })
      .getRawOne<{ activeLotsCount: string; blockedLotsCount: string }>();

    const offerStats = await this.offerRepository
      .createQueryBuilder('offer')
      .select('COALESCE(SUM(offer.unitsAtRisk), 0)', 'unitsAtRisk')
      .addSelect('COUNT(offer.id)', 'activeOffersCount')
      .where('offer.idCompany = :idCompany', { idCompany })
      .andWhere('offer.isActive = true')
      .getRawOne<{ unitsAtRisk: string; activeOffersCount: string }>();

    const movementStats = await this.movementRepository
      .createQueryBuilder('movement')
      .select(
        `COALESCE(SUM(movement.quantity * movement."appliedUnitPrice") FILTER (WHERE movement."movementType" = 'RESCUE_SALE'), 0)`,
        'rescuedRevenueAmount',
      )
      .addSelect(
        `COALESCE(SUM(movement.quantity) FILTER (WHERE movement."movementType" = 'EXPIRED_LOSS'), 0)`,
        'blockedWasteUnits',
      )
      .addSelect(
        `COALESCE(SUM(movement.quantity * movement."appliedUnitPrice") FILTER (WHERE movement."movementType" = 'EXPIRED_LOSS'), 0)`,
        'blockedWasteAmount',
      )
      .where('movement.idCompany = :idCompany', { idCompany })
      .getRawOne<{
        rescuedRevenueAmount: string;
        blockedWasteUnits: string;
        blockedWasteAmount: string;
      }>();

    return {
      activeLotsCount: Number(lotStats?.activeLotsCount ?? 0),
      blockedLotsCount: Number(lotStats?.blockedLotsCount ?? 0),
      activeOffersCount: Number(offerStats?.activeOffersCount ?? 0),
      unitsAtRiskCount: Number(offerStats?.unitsAtRisk ?? 0),
      rescuedRevenueAmount: new BigNumber(
        movementStats?.rescuedRevenueAmount ?? 0,
      )
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
        .toFixed(2),
      blockedWasteUnits: Number(movementStats?.blockedWasteUnits ?? 0),
      blockedWasteAmount: new BigNumber(movementStats?.blockedWasteAmount ?? 0)
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
        .toFixed(2),
    };
  }

  private async getProductDailyVelocityMap(
    manager: EntityManager,
    idCompany: string,
    referenceDate: Date,
  ): Promise<Map<string, BigNumber>> {
    const windowDays = 15;
    const fifteenDaysAgo = new Date(referenceDate.getTime());
    fifteenDaysAgo.setUTCDate(fifteenDaysAgo.getUTCDate() - windowDays);

    const rows = await manager
      .getRepository(InventoryMovementSchema)
      .createQueryBuilder('movement')
      .innerJoin('movement.lot', 'lot')
      .select('lot.idProduct', 'idProduct')
      .addSelect('COALESCE(SUM(movement.quantity), 0)', 'totalSold')
      .addSelect('COUNT(DISTINCT DATE(movement.movementDate))', 'activeDays')
      .where('movement.idCompany = :idCompany', { idCompany })
      .andWhere('movement.movementType IN (:...salesTypes)', {
        salesTypes: ['FEFO_SALE', 'RESCUE_SALE'],
      })
      .andWhere('movement.movementDate >= :fifteenDaysAgo', { fifteenDaysAgo })
      .groupBy('lot.idProduct')
      .getRawMany<{
        idProduct: string;
        totalSold: string;
        activeDays: string;
      }>();

    const velocityMap = new Map<string, BigNumber>();
    for (const row of rows) {
      const activeDays = Number(row.activeDays ?? 0);
      const daily =
        activeDays > 0
          ? new BigNumber(row.totalSold ?? 0)
              .dividedBy(activeDays)
              .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
          : new BigNumber(0);
      velocityMap.set(row.idProduct, daily);
    }
    return velocityMap;
  }

  private async loadOffersByLotIds(
    offerRepo: Repository<LiquidationOfferSchema>,
    lotIds: string[],
  ): Promise<Map<string, LiquidationOfferSchema>> {
    const offerMap = new Map<string, LiquidationOfferSchema>();
    if (lotIds.length === 0) {
      return offerMap;
    }
    const offers = await offerRepo.find({
      where: { idLot: In(lotIds) },
    });
    for (const offer of offers) {
      offerMap.set(offer.idLot, offer);
    }
    return offerMap;
  }

  private resolveDiscountPercentage(daysRemaining: number): number {
    if (daysRemaining === 1) {
      return 60;
    }
    if (daysRemaining >= 2 && daysRemaining <= 3) {
      return 45;
    }
    if (daysRemaining >= 4 && daysRemaining <= 5) {
      return 30;
    }
    return 0;
  }

  private buildPickupScheduleWindow(
    referenceDate: Date,
    startHm = '16:00',
    endHm = '21:00',
  ): { pickupStartTime: Date; pickupEndTime: Date } {
    const [startHour, startMinute] = startHm.split(':').map(Number);
    const [endHour, endMinute] = endHm.split(':').map(Number);

    const start = new Date(referenceDate.getTime());
    start.setHours(
      Number.isFinite(startHour) ? startHour : 16,
      Number.isFinite(startMinute) ? startMinute : 0,
      0,
      0,
    );

    const end = new Date(referenceDate.getTime());
    end.setHours(
      Number.isFinite(endHour) ? endHour : 21,
      Number.isFinite(endMinute) ? endMinute : 0,
      0,
      0,
    );

    if (end <= start) {
      end.setDate(start.getDate() + 1);
    }

    return { pickupStartTime: start, pickupEndTime: end };
  }

  private normalizeReferenceDate(dateStr?: string): Date {
    if (!dateStr) {
      return new Date();
    }
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('Fecha de referencia inválida.');
    }
    return parsed;
  }

  private toIsoDate(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  private calculateDaysRemaining(
    expirationDateStr: string,
    todayIso: string,
  ): number {
    const expMs = Date.parse(`${expirationDateStr.slice(0, 10)}T00:00:00.000Z`);
    const todayMs = Date.parse(`${todayIso.slice(0, 10)}T00:00:00.000Z`);
    return Math.round((expMs - todayMs) / 86400000);
  }
}
