import { BadRequestException } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';
import { EntityManager, Repository } from 'typeorm';
import { CompanySchema } from '../../../auth/schemas/company.schema';
import { InventoryLotSchema } from '../../inventory-lots/schemas/inventory-lot.schema';
import { InventoryMovementSchema } from '../../inventory-movements/schemas/inventory-movement.schema';
import { LiquidationOfferSchema } from '../schemas/liquidation-offer.schema';
import { CoreInventoryService } from '../core-inventory.service';

describe('CoreInventoryService', () => {
  const companyId = '21762119-c2d8-4ada-bdca-46f3c8f30f92';
  const adminUserId = '81762119-c2d8-4ada-bdca-46f3c8f30f98';
  const customerUserId = '91762119-c2d8-4ada-bdca-46f3c8f30f99';
  const productCheeseId = '41762119-c2d8-4ada-bdca-46f3c8f30f94';
  const productYogurtId = '51762119-c2d8-4ada-bdca-46f3c8f30f95';

  const createServiceWithMockManager = (
    mockManager: Partial<EntityManager>,
  ) => {
    const transactionRunner = {
      transaction: jest.fn((cb: (m: EntityManager) => Promise<unknown>) =>
        cb(mockManager as EntityManager),
      ),
    };

    const lotRepo = {
      manager: transactionRunner,
    } as unknown as Repository<InventoryLotSchema>;

    const movementRepo = {} as Repository<InventoryMovementSchema>;
    const offerRepo = {
      manager: transactionRunner,
    } as unknown as Repository<LiquidationOfferSchema>;

    const i18n = {
      translate: jest.fn(
        (key: string, opts?: { args?: Record<string, string> }) => {
          if (opts?.args) {
            return `${key}:${JSON.stringify(opts.args)}`;
          }
          return key;
        },
      ),
    } as unknown as I18nService;

    return new CoreInventoryService(lotRepo, movementRepo, offerRepo, i18n);
  };

  it('auditExpiringStock should compute velocity over active sale days, zero-out expired waste, and preserve active offers', async () => {
    const savedMovements: InventoryMovementSchema[] = [];
    const savedOffers: LiquidationOfferSchema[] = [];

    const expiredLot = {
      id: 'lot-expired-1',
      idCompany: companyId,
      idProduct: 'prod-fresa',
      lotCode: 'LOT-FRE-EXP',
      currentStock: 5,
      unitCost: '1.50',
      basePrice: '3.40',
      expirationDate: '2026-11-25',
      isBlocked: false,
      product: { id: 'prod-fresa', name: 'Fresas Seleccionadas' },
    } as unknown as InventoryLotSchema;

    const cheeseLot = {
      id: 'lot-cheese-1',
      idCompany: companyId,
      idProduct: productCheeseId,
      lotCode: 'LOT-QUE-AUD',
      currentStock: 12,
      unitCost: '2.20',
      basePrice: '4.80',
      expirationDate: '2026-11-28',
      isBlocked: false,
      product: { id: productCheeseId, name: 'Queso Fresco Artesanal' },
    } as unknown as InventoryLotSchema;

    const persistentActiveLot = {
      id: 'lot-yogurt-active',
      idCompany: companyId,
      idProduct: productYogurtId,
      lotCode: 'LOT-YOG-001',
      currentStock: 2,
      unitCost: '3.10',
      basePrice: '6.50',
      expirationDate: '2026-11-29',
      isBlocked: false,
      product: { id: productYogurtId, name: 'Pack Yogurt Griego' },
    } as unknown as InventoryLotSchema;

    const existingOfferForYogurt = {
      id: 'offer-yog-1',
      idCompany: companyId,
      idLot: persistentActiveLot.id,
      discountPercentage: 45,
      offerPrice: '3.58',
      unitsAtRisk: 4,
      pickupStartTime: new Date('2026-11-26T16:00:00.000Z'),
      pickupEndTime: new Date('2026-11-26T21:00:00.000Z'),
      isScheduleCustomized: true,
      isActive: true,
    } as LiquidationOfferSchema;

    const lotQueryBuilder = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest
        .fn()
        .mockResolvedValue([expiredLot, cheeseLot, persistentActiveLot]),
    };

    const movementQueryBuilder = {
      innerJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([
        { idProduct: productCheeseId, totalSold: '2', activeDays: '1' },
        { idProduct: productYogurtId, totalSold: '20', activeDays: '2' },
      ]),
    };

    const mockManager: Partial<EntityManager> = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === CompanySchema) {
          return {
            findOne: jest.fn().mockResolvedValue({
              id: companyId,
              defaultPickupStart: '16:00',
              defaultPickupEnd: '21:00',
            }),
          };
        }
        if (entity === InventoryLotSchema) {
          return {
            createQueryBuilder: jest.fn().mockReturnValue(lotQueryBuilder),
            save: jest.fn((item: InventoryLotSchema) => Promise.resolve(item)),
          };
        }
        if (entity === InventoryMovementSchema) {
          return {
            createQueryBuilder: jest.fn().mockReturnValue(movementQueryBuilder),
            create: jest.fn((data: Partial<InventoryMovementSchema>) => data),
            save: jest.fn((item: InventoryMovementSchema) => {
              savedMovements.push(item);
              return Promise.resolve(item);
            }),
          };
        }
        if (entity === LiquidationOfferSchema) {
          return {
            find: jest.fn().mockResolvedValue([existingOfferForYogurt]),
            create: jest.fn((data: Partial<LiquidationOfferSchema>) => data),
            save: jest.fn((item: LiquidationOfferSchema) => {
              savedOffers.push(item);
              return Promise.resolve(item);
            }),
          };
        }
        return {};
      }) as unknown as EntityManager['getRepository'],
    };

    const service = createServiceWithMockManager(mockManager);
    const result = await service.auditExpiringStock(companyId, adminUserId, {
      referenceDate: '2026-11-26',
    });

    expect(lotQueryBuilder.setLock).toHaveBeenCalledWith(
      'pessimistic_write',
      undefined,
      ['lot'],
    );
    expect(result.expiredLotsBlocked).toBe(1);
    expect(result.totalWasteUnits).toBe(5);
    expect(result.totalWasteValue).toBe('7.50');
    expect(expiredLot.isBlocked).toBe(true);
    expect(expiredLot.currentStock).toBe(0);
    expect(savedMovements[0].movementType).toBe('EXPIRED_LOSS');
    expect(savedMovements[0].stockQuantityBefore).toBe(5);
    expect(savedMovements[0].stockQuantityAfter).toBe(0);

    const cheeseDetail = result.details.find((d) => d.idLot === cheeseLot.id)!;
    expect(cheeseDetail.action).toBe('LIQUIDATION_ACTIVATED');
    expect(cheeseDetail.dailyVelocity).toBe('2.00');
    expect(cheeseDetail.projectedSales).toBe('4.00');
    expect(cheeseDetail.discountPercentage).toBe(45);
    expect(cheeseDetail.offerPrice).toBe('2.64');

    const persistentDetail = result.details.find(
      (d) => d.idLot === persistentActiveLot.id,
    )!;
    expect(persistentDetail.action).toBe('LIQUIDATION_MAINTAINED');
    expect(existingOfferForYogurt.isActive).toBe(true);
  });

  it('dispatchFirstExpiring should perform multi-lot integer deduction using FOR UPDATE in expiration order', async () => {
    const savedMovements: InventoryMovementSchema[] = [];

    const lot1 = {
      id: 'lot-yog-1',
      idCompany: companyId,
      idProduct: productYogurtId,
      lotCode: 'LOT-YOG-001',
      currentStock: 4,
      basePrice: '6.50',
      expirationDate: '2026-11-29',
      isBlocked: false,
      product: {
        id: productYogurtId,
        code: 'PROD-YOGURT',
        name: 'Pack Yogurt Griego x6',
        unitMeasure: 'PACK',
      },
    } as unknown as InventoryLotSchema;

    const lot2 = {
      id: 'lot-yog-2',
      idCompany: companyId,
      idProduct: productYogurtId,
      lotCode: 'LOT-YOG-002',
      currentStock: 15,
      basePrice: '6.50',
      expirationDate: '2026-12-14',
      isBlocked: false,
      product: {
        id: productYogurtId,
        code: 'PROD-YOGURT',
        name: 'Pack Yogurt Griego x6',
        unitMeasure: 'PACK',
      },
    } as unknown as InventoryLotSchema;

    const offerLot1 = {
      id: 'offer-yog-1',
      idCompany: companyId,
      idLot: lot1.id,
      discountPercentage: 45,
      offerPrice: '3.58',
      unitsAtRisk: 4,
      isActive: true,
    } as LiquidationOfferSchema;

    const lotQueryBuilder = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([lot1, lot2]),
    };

    const mockManager: Partial<EntityManager> = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === InventoryLotSchema) {
          return {
            createQueryBuilder: jest.fn().mockReturnValue(lotQueryBuilder),
            save: jest.fn((item: InventoryLotSchema) => Promise.resolve(item)),
          };
        }
        if (entity === LiquidationOfferSchema) {
          return {
            find: jest.fn().mockResolvedValue([offerLot1]),
            save: jest.fn((item: LiquidationOfferSchema) =>
              Promise.resolve(item),
            ),
          };
        }
        if (entity === InventoryMovementSchema) {
          return {
            create: jest.fn((data: Partial<InventoryMovementSchema>) => data),
            save: jest.fn((item: InventoryMovementSchema) => {
              savedMovements.push(item);
              return Promise.resolve(item);
            }),
          };
        }
        return {};
      }) as unknown as EntityManager['getRepository'],
    };

    const service = createServiceWithMockManager(mockManager);
    const receipt = await service.dispatchFirstExpiring(
      companyId,
      adminUserId,
      {
        idProduct: productYogurtId,
        requestedQuantity: 6,
        referenceDate: '2026-11-26',
      },
    );

    expect(receipt.breakdown).toHaveLength(2);
    expect(receipt.breakdown[0].lotCode).toBe('LOT-YOG-001');
    expect(receipt.breakdown[0].quantityDeducted).toBe(4);
    expect(receipt.breakdown[0].appliedPrice).toBe('3.58');
    expect(receipt.breakdown[0].movementType).toBe('RESCUE_SALE');
    expect(offerLot1.isActive).toBe(false);

    expect(receipt.breakdown[1].lotCode).toBe('LOT-YOG-002');
    expect(receipt.breakdown[1].quantityDeducted).toBe(2);
    expect(receipt.breakdown[1].appliedPrice).toBe('6.50');
    expect(receipt.breakdown[1].movementType).toBe('FEFO_SALE');
    expect(lot2.currentStock).toBe(13);
    expect(savedMovements[0].operationId).toBe(savedMovements[1].operationId);
  });

  it('rescueMarketplaceOffer should reject quantity exceeding offer lot stock without jumping to future regular lots', async () => {
    const todayPlusTwo = new Date();
    todayPlusTwo.setUTCDate(todayPlusTwo.getUTCDate() + 2);
    const futureIso = todayPlusTwo.toISOString().slice(0, 10);

    const offer = {
      id: 'offer-pan-1',
      idCompany: companyId,
      idLot: 'lot-pan-1',
      discountPercentage: 45,
      offerPrice: '3.96',
      unitsAtRisk: 3,
      isActive: true,
      company: { tradeName: 'Panadería San Juan' },
      lot: {
        id: 'lot-pan-1',
        lotCode: 'LOT-PAN-SJ1',
        currentStock: 3,
        basePrice: '7.20',
        expirationDate: futureIso,
        isBlocked: false,
        product: {
          id: 'prod-pan',
          code: 'PROD-PAN-SJ',
          name: 'Pan Artesanal',
          unitMeasure: 'PACK',
        },
      },
    } as unknown as LiquidationOfferSchema;

    const offerQueryBuilder = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(offer),
    };

    const mockManager: Partial<EntityManager> = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === LiquidationOfferSchema) {
          return {
            createQueryBuilder: jest.fn().mockReturnValue(offerQueryBuilder),
          };
        }
        return {};
      }) as unknown as EntityManager['getRepository'],
    };

    const service = createServiceWithMockManager(mockManager);

    await expect(
      service.rescueMarketplaceOffer(offer.id, { quantity: 5 }, customerUserId),
    ).rejects.toThrow(BadRequestException);

    expect(offerQueryBuilder.setLock).toHaveBeenCalledWith(
      'pessimistic_write',
      undefined,
      ['offer', 'lot'],
    );
  });
});
