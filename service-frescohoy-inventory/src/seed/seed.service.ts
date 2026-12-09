import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { CategoryEntity } from '../modules/inventory/categories/entities/category.entity';
import { CompanyEntity } from '../modules/auth/entities/company.entity';
import { InventoryLotEntity } from '../modules/inventory/inventory-lots/entities/inventory-lot.entity';
import { InventoryMovementEntity } from '../modules/inventory/inventory-movements/entities/inventory-movement.entity';
import { LiquidationOfferEntity } from '../modules/inventory/core-inventory/entities/liquidation-offer.entity';
import { ProductEntity } from '../modules/inventory/products/entities/product.entity';
import { ProductUnitEntity } from '../modules/inventory/product-units/entities/product-unit.entity';
import { UnitEntity } from '../modules/administration/unit/entities/unit.entity';
import { UserEntity } from '../modules/auth/entities/user.entity';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);
  private readonly company1Id = '21762119-c2d8-4ada-bdca-46f3c8f30f92';
  private readonly company2Id = '31762119-c2d8-4ada-bdca-46f3c8f30f93';
  private readonly admin1Id = '81762119-c2d8-4ada-bdca-46f3c8f30f98';
  private readonly admin2Id = '82762119-c2d8-4ada-bdca-46f3c8f30f97';
  private readonly customer1Id = '91762119-c2d8-4ada-bdca-46f3c8f30f99';

  constructor(
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
  ) {}

  async run(reset = false): Promise<{
    companies: number;
    users: number;
    products: number;
    productUnits: number;
    lots: number;
    movements: number;
    offers: number;
    categories: number;
    units: number;
  }> {
    return this.companyRepository.manager.transaction(
      async (manager: EntityManager) => {
        const companyRepo = manager.getRepository(CompanyEntity);
        const categoryRepo = manager.getRepository(CategoryEntity);
        const unitRepo = manager.getRepository(UnitEntity);
        const userRepo = manager.getRepository(UserEntity);
        const productRepo = manager.getRepository(ProductEntity);
        const productUnitRepo = manager.getRepository(ProductUnitEntity);
        const lotRepo = manager.getRepository(InventoryLotEntity);
        const movementRepo = manager.getRepository(InventoryMovementEntity);
        const offerRepo = manager.getRepository(LiquidationOfferEntity);

        const seedCatalogDataIfNeeded = async () => {
          if ((await categoryRepo.count()) === 0) {
            await categoryRepo.save(
              categoryRepo.create([
                {
                  idCompany: this.company1Id,
                  code: 'LACTEOS',
                  name: 'Lácteos y Refrigerados',
                  description:
                    'Yogurts, quesos frescos, derivados lácteos y refrigerados.',
                  isActive: true,
                },
                {
                  idCompany: this.company1Id,
                  code: 'FRUTAS',
                  name: 'Frutas y Vegetales',
                  description:
                    'Fruta fresca seleccionada y hortalizas del día.',
                  isActive: true,
                },
                {
                  idCompany: this.company1Id,
                  code: 'BEBIDAS',
                  name: 'Bebidas Naturales',
                  description:
                    'Jugos prensados en frío y bebidas naturales sin conservantes.',
                  isActive: true,
                },
                {
                  idCompany: this.company2Id,
                  code: 'PANADERIA',
                  name: 'Panadería del Día',
                  description:
                    'Pan artesanal, masa madre y bollería recién horneada.',
                  isActive: true,
                },
              ] as DeepPartial<CategoryEntity>[]),
            );
          }

          if ((await unitRepo.count()) === 0) {
            await unitRepo.save(
              unitRepo.create([
                {
                  code: 'UND',
                  name: 'Unidad',
                  symbol: 'UND',
                  allowsDecimals: false,
                  isActive: true,
                },
                {
                  code: 'PACK',
                  name: 'Pack',
                  symbol: 'PCK',
                  allowsDecimals: false,
                  isActive: true,
                },
                {
                  code: 'BOX',
                  name: 'Caja',
                  symbol: 'CAJ',
                  allowsDecimals: false,
                  isActive: true,
                },
                {
                  code: 'TRAY',
                  name: 'Bandeja',
                  symbol: 'BND',
                  allowsDecimals: false,
                  isActive: true,
                },
              ] as DeepPartial<UnitEntity>[]),
            );
          }
          if ((await productUnitRepo.count()) === 0) {
            const allProducts = await productRepo.find();
            const allUnits = await unitRepo.find();
            const unitByCode = new Map(allUnits.map((u) => [u.code, u]));
            const fallbackUnit = unitByCode.get('UND') ?? allUnits[0];
            if (fallbackUnit && allProducts.length > 0) {
              const unitRows: DeepPartial<ProductUnitEntity>[] = [];
              for (const prod of allProducts) {
                const matched =
                  unitByCode.get(prod.unitMeasure.toUpperCase()) ??
                  fallbackUnit;
                unitRows.push({
                  idCompany: prod.idCompany,
                  idProduct: prod.id,
                  idUnit: matched.id,
                  code: `${prod.code}-BASE`.slice(0, 50),
                  name: matched.name,
                  conversionFactor: 1,
                  isBaseUnit: true,
                  isPurchaseUnit: true,
                  isSaleUnit: true,
                  isActive: true,
                });
                const boxUnit = unitByCode.get('BOX');
                if (boxUnit && matched.id !== boxUnit.id) {
                  unitRows.push({
                    idCompany: prod.idCompany,
                    idProduct: prod.id,
                    idUnit: boxUnit.id,
                    code: `${prod.code}-BOX12`.slice(0, 50),
                    name: 'Caja x12',
                    conversionFactor: 12,
                    isBaseUnit: false,
                    isPurchaseUnit: true,
                    isSaleUnit: true,
                    isActive: true,
                  });
                }
              }
              await productUnitRepo.save(productUnitRepo.create(unitRows));
            }
          }
        };

        const existingCompanies = await companyRepo.count();
        if (existingCompanies > 0 && !reset) {
          await seedCatalogDataIfNeeded();
          this.logger.log(
            'Seed dataset already exists. Catalog defaults ensured.',
          );
          return {
            companies: existingCompanies,
            users: await userRepo.count(),
            products: await productRepo.count(),
            productUnits: await productUnitRepo.count(),
            lots: await lotRepo.count(),
            movements: await movementRepo.count(),
            offers: await offerRepo.count(),
            categories: await categoryRepo.count(),
            units: await unitRepo.count(),
          };
        }

        if (reset) {
          await offerRepo.createQueryBuilder().delete().execute();
          await movementRepo.createQueryBuilder().delete().execute();
          await lotRepo.createQueryBuilder().delete().execute();
          await productUnitRepo.createQueryBuilder().delete().execute();
          await productRepo.createQueryBuilder().delete().execute();
          await categoryRepo.createQueryBuilder().delete().execute();
          await unitRepo.createQueryBuilder().delete().execute();
          await userRepo.createQueryBuilder().delete().execute();
          await companyRepo.createQueryBuilder().delete().execute();
        }

        const companies = await companyRepo.save(
          companyRepo.create([
            {
              id: this.company1Id,
              code: 'FHC-DIST-01',
              taxId: '1790011223001',
              tradeName: 'Distribuidora FrescoHoy Mayorista',
              address: 'Av. Amazonas y Naciones Unidas, Quito',
              defaultPickupStart: '16:00',
              defaultPickupEnd: '21:00',
              isActive: true,
            },
            {
              id: this.company2Id,
              code: 'SJN-MKT-02',
              taxId: '1790099887001',
              tradeName: 'Panadería y Mercado San Juan',
              address: 'Av. de los Shyris y Portugal, Quito',
              defaultPickupStart: '17:00',
              defaultPickupEnd: '21:30',
              isActive: true,
            },
          ] as DeepPartial<CompanyEntity>[]),
        );

        const adminHash = await bcrypt.hash('Admin1234*', 10);
        const customerHash = await bcrypt.hash('Cliente1234*', 10);

        const users = await userRepo.save(
          userRepo.create([
            {
              id: this.admin1Id,
              idCompany: this.company1Id,
              identification: '1790011223',
              firstName: 'Andrea',
              lastName: 'Mendoza',
              email: 'admin@frescohoy.ec',
              passwordHash: adminHash,
              role: 'ADMIN',
              isActive: true,
            },
            {
              id: this.admin2Id,
              idCompany: this.company2Id,
              identification: '1790099887',
              firstName: 'Carlos',
              lastName: 'Paredes',
              email: 'sanjuan@frescohoy.ec',
              passwordHash: adminHash,
              role: 'ADMIN',
              isActive: true,
            },
            {
              id: this.customer1Id,
              idCompany: null,
              identification: '1722334455',
              firstName: 'Sofía',
              lastName: 'Villavicencio',
              email: 'cliente@frescohoy.ec',
              passwordHash: customerHash,
              role: 'CUSTOMER',
              isActive: true,
            },
          ] as DeepPartial<UserEntity>[]),
        );

        await seedCatalogDataIfNeeded();
        const seededCategories = await categoryRepo.find();
        const catByCompanyAndName = new Map(
          seededCategories.map((c) => [`${c.idCompany}::${c.name}`, c.id]),
        );

        const products = await productRepo.save(
          productRepo.create([
            {
              idCompany: this.company1Id,
              idCategory: catByCompanyAndName.get(
                `${this.company1Id}::Lácteos y Refrigerados`,
              )!,
              code: 'PROD-YOGURT',
              name: 'Pack Yogurt Griego Natural x6',
              categoryName: 'Lácteos y Refrigerados',
              description:
                'Pack familiar refrigerado ideal para demostrar salto multi-lote FEFO.',
              unitMeasure: 'PACK',
              basePrice: '6.50',
              isPerishable: true,
              isActive: true,
            },
            {
              idCompany: this.company1Id,
              idCategory: catByCompanyAndName.get(
                `${this.company1Id}::Lácteos y Refrigerados`,
              )!,
              code: 'PROD-QUESO-AUD',
              name: 'Caja Queso Fresco Artesanal 500g',
              categoryName: 'Lácteos y Refrigerados',
              description:
                'Producto con baja rotación listo para activar liquidación en vivo al auditar.',
              unitMeasure: 'BOX',
              basePrice: '4.80',
              isPerishable: true,
              isActive: true,
            },
            {
              idCompany: this.company1Id,
              idCategory: catByCompanyAndName.get(
                `${this.company1Id}::Frutas y Vegetales`,
              )!,
              code: 'PROD-FRESA',
              name: 'Bandeja Fresas Seleccionadas 400g',
              categoryName: 'Frutas y Vegetales',
              description:
                'Producto con lote caducado para demostrar bloqueo automático por merma.',
              unitMeasure: 'PACK',
              basePrice: '3.40',
              isPerishable: true,
              isActive: true,
            },
            {
              idCompany: this.company1Id,
              idCategory: catByCompanyAndName.get(
                `${this.company1Id}::Bebidas Naturales`,
              )!,
              code: 'PROD-JUGO',
              name: 'Pack Jugo Verde Prensado x4',
              categoryName: 'Bebidas Naturales',
              description:
                'Jugo prensado en frío sin conservantes con oferta activa en FrescoHoy.',
              unitMeasure: 'PACK',
              basePrice: '8.00',
              isPerishable: true,
              isActive: true,
            },
            {
              idCompany: this.company1Id,
              idCategory: catByCompanyAndName.get(
                `${this.company1Id}::Lácteos y Refrigerados`,
              )!,
              code: 'PROD-MOZ',
              name: 'Pack Mozzarella Hilada x2',
              categoryName: 'Lácteos y Refrigerados',
              description:
                'Queso mozzarella fresca próxima a caducar con máximo descuento.',
              unitMeasure: 'PACK',
              basePrice: '5.50',
              isPerishable: true,
              isActive: true,
            },
            {
              idCompany: this.company2Id,
              idCategory: catByCompanyAndName.get(
                `${this.company2Id}::Panadería del Día`,
              )!,
              code: 'PROD-PAN-SJ',
              name: 'Pack Pan Artesanal Masa Madre x4',
              categoryName: 'Panadería del Día',
              description:
                'Horneado diario de masa madre listo para oferta en tienda San Juan.',
              unitMeasure: 'PACK',
              basePrice: '7.20',
              isPerishable: true,
              isActive: true,
            },
            {
              idCompany: this.company2Id,
              idCategory: catByCompanyAndName.get(
                `${this.company2Id}::Panadería del Día`,
              )!,
              code: 'PROD-CRO-SJ',
              name: 'Pack Croissants de Mantequilla x6',
              categoryName: 'Panadería del Día',
              description:
                'Bollería artesanal del día con oferta urgente del 60%.',
              unitMeasure: 'PACK',
              basePrice: '6.00',
              isPerishable: true,
              isActive: true,
            },
          ] as DeepPartial<ProductEntity>[]),
        );

        const prodByCode = new Map(products.map((p) => [p.code, p]));
        const addDaysIso = (offsetDays: number): string => {
          const d = new Date();
          d.setUTCDate(d.getUTCDate() + offsetDays);
          return d.toISOString().slice(0, 10);
        };
        const daysAgoDate = (daysAgo: number): Date => {
          const d = new Date();
          d.setUTCDate(d.getUTCDate() - daysAgo);
          return d;
        };

        const lots = await lotRepo.save(
          lotRepo.create([
            {
              idCompany: this.company1Id,
              idProduct: prodByCode.get('PROD-YOGURT')!.id,
              supplierName: 'Lácteos de los Andes S.A.',
              lotCode: 'LOT-YOG-001',
              initialQuantity: 20,
              currentStock: 4,
              unitCost: '3.10',
              basePrice: '6.50',
              entryDate: addDaysIso(-9),
              expirationDate: addDaysIso(3),
              isBlocked: false,
            },
            {
              idCompany: this.company1Id,
              idProduct: prodByCode.get('PROD-YOGURT')!.id,
              supplierName: 'Lácteos de los Andes S.A.',
              lotCode: 'LOT-YOG-002',
              initialQuantity: 25,
              currentStock: 15,
              unitCost: '3.10',
              basePrice: '6.50',
              entryDate: addDaysIso(-2),
              expirationDate: addDaysIso(18),
              isBlocked: false,
            },
            {
              idCompany: this.company1Id,
              idProduct: prodByCode.get('PROD-QUESO-AUD')!.id,
              supplierName: 'Queserías del Valle Cía. Ltda.',
              lotCode: 'LOT-QUE-AUD',
              initialQuantity: 15,
              currentStock: 12,
              unitCost: '2.20',
              basePrice: '4.80',
              entryDate: addDaysIso(-6),
              expirationDate: addDaysIso(2),
              isBlocked: false,
            },
            {
              idCompany: this.company1Id,
              idProduct: prodByCode.get('PROD-FRESA')!.id,
              supplierName: 'Agropecuaria Valle Verde',
              lotCode: 'LOT-FRE-EXP',
              initialQuantity: 10,
              currentStock: 5,
              unitCost: '1.50',
              basePrice: '3.40',
              entryDate: addDaysIso(-10),
              expirationDate: addDaysIso(-1),
              isBlocked: false,
            },
            {
              idCompany: this.company1Id,
              idProduct: prodByCode.get('PROD-JUGO')!.id,
              supplierName: 'Bebidas Naturales Andinas',
              lotCode: 'LOT-JUG-001',
              initialQuantity: 16,
              currentStock: 10,
              unitCost: '3.90',
              basePrice: '8.00',
              entryDate: addDaysIso(-4),
              expirationDate: addDaysIso(4),
              isBlocked: false,
            },
            {
              idCompany: this.company1Id,
              idProduct: prodByCode.get('PROD-MOZ')!.id,
              supplierName: 'Lácteos de los Andes S.A.',
              lotCode: 'LOT-MOZ-001',
              initialQuantity: 12,
              currentStock: 6,
              unitCost: '2.50',
              basePrice: '5.50',
              entryDate: addDaysIso(-7),
              expirationDate: addDaysIso(1),
              isBlocked: false,
            },
            {
              idCompany: this.company2Id,
              idProduct: prodByCode.get('PROD-PAN-SJ')!.id,
              supplierName: 'Molinos y Harinas El Trigal',
              lotCode: 'LOT-PAN-SJ1',
              initialQuantity: 20,
              currentStock: 8,
              unitCost: '3.20',
              basePrice: '7.20',
              entryDate: addDaysIso(-3),
              expirationDate: addDaysIso(2),
              isBlocked: false,
            },
            {
              idCompany: this.company2Id,
              idProduct: prodByCode.get('PROD-CRO-SJ')!.id,
              supplierName: 'Mantequería Sierra Centro',
              lotCode: 'LOT-CRO-SJ1',
              initialQuantity: 14,
              currentStock: 5,
              unitCost: '2.60',
              basePrice: '6.00',
              entryDate: addDaysIso(-4),
              expirationDate: addDaysIso(1),
              isBlocked: false,
            },
          ] as DeepPartial<InventoryLotEntity>[]),
        );

        const lotByCode = new Map(lots.map((l) => [l.lotCode, l]));

        const movements = await movementRepo.save(
          movementRepo.create([
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-YOG-001')!.id,
              idUser: this.admin1Id,
              movementType: 'ENTRY',
              quantity: 20,
              stockQuantityBefore: 0,
              stockQuantityAfter: 20,
              appliedUnitPrice: '3.10',
              notes: 'Ingreso inicial Yogurt Griego Lote 1',
              movementDate: daysAgoDate(9),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-YOG-001')!.id,
              idUser: this.admin1Id,
              movementType: 'FEFO_SALE',
              quantity: 16,
              stockQuantityBefore: 20,
              stockQuantityAfter: 4,
              appliedUnitPrice: '6.50',
              notes: 'Despacho FEFO regular previo',
              movementDate: daysAgoDate(3),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-YOG-002')!.id,
              idUser: this.admin1Id,
              movementType: 'ENTRY',
              quantity: 25,
              stockQuantityBefore: 0,
              stockQuantityAfter: 25,
              appliedUnitPrice: '3.10',
              notes: 'Reposición Yogurt Griego Lote 2',
              movementDate: daysAgoDate(2),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-YOG-002')!.id,
              idUser: this.admin1Id,
              movementType: 'FEFO_SALE',
              quantity: 10,
              stockQuantityBefore: 25,
              stockQuantityAfter: 15,
              appliedUnitPrice: '6.50',
              notes: 'Venta de rotación normal Lote 2',
              movementDate: daysAgoDate(1),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-QUE-AUD')!.id,
              idUser: this.admin1Id,
              movementType: 'ENTRY',
              quantity: 15,
              stockQuantityBefore: 0,
              stockQuantityAfter: 15,
              appliedUnitPrice: '2.20',
              notes: 'Ingreso Queso Fresco Artesanal',
              movementDate: daysAgoDate(6),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-QUE-AUD')!.id,
              idUser: this.admin1Id,
              movementType: 'FEFO_SALE',
              quantity: 3,
              stockQuantityBefore: 15,
              stockQuantityAfter: 12,
              appliedUnitPrice: '4.80',
              notes:
                'Venta lenta en los últimos 15 días (1 día activo = 3 uds)',
              movementDate: daysAgoDate(3),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-FRE-EXP')!.id,
              idUser: this.admin1Id,
              movementType: 'ENTRY',
              quantity: 10,
              stockQuantityBefore: 0,
              stockQuantityAfter: 10,
              appliedUnitPrice: '1.50',
              notes: 'Ingreso Bandeja Fresas Seleccionadas',
              movementDate: daysAgoDate(10),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-FRE-EXP')!.id,
              idUser: this.admin1Id,
              movementType: 'FEFO_SALE',
              quantity: 5,
              stockQuantityBefore: 10,
              stockQuantityAfter: 5,
              appliedUnitPrice: '3.40',
              notes: 'Venta parcial previa al vencimiento',
              movementDate: daysAgoDate(5),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-JUG-001')!.id,
              idUser: this.admin1Id,
              movementType: 'ENTRY',
              quantity: 16,
              stockQuantityBefore: 0,
              stockQuantityAfter: 16,
              appliedUnitPrice: '3.90',
              notes: 'Ingreso Pack Jugo Verde Prensado',
              movementDate: daysAgoDate(4),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-JUG-001')!.id,
              idUser: this.customer1Id,
              movementType: 'RESCUE_SALE',
              quantity: 6,
              stockQuantityBefore: 16,
              stockQuantityAfter: 10,
              appliedUnitPrice: '5.60',
              notes: 'Rescate FrescoHoy cliente (-30%)',
              movementDate: daysAgoDate(1),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-MOZ-001')!.id,
              idUser: this.admin1Id,
              movementType: 'ENTRY',
              quantity: 12,
              stockQuantityBefore: 0,
              stockQuantityAfter: 12,
              appliedUnitPrice: '2.50',
              notes: 'Ingreso Pack Mozzarella Hilada',
              movementDate: daysAgoDate(7),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-MOZ-001')!.id,
              idUser: this.customer1Id,
              movementType: 'RESCUE_SALE',
              quantity: 6,
              stockQuantityBefore: 12,
              stockQuantityAfter: 6,
              appliedUnitPrice: '2.20',
              notes: 'Rescate FrescoHoy cliente (-60%)',
              movementDate: daysAgoDate(1),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company2Id,
              idLot: lotByCode.get('LOT-PAN-SJ1')!.id,
              idUser: this.admin2Id,
              movementType: 'ENTRY',
              quantity: 20,
              stockQuantityBefore: 0,
              stockQuantityAfter: 20,
              appliedUnitPrice: '3.20',
              notes: 'Ingreso Pan Masa Madre San Juan',
              movementDate: daysAgoDate(3),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company2Id,
              idLot: lotByCode.get('LOT-PAN-SJ1')!.id,
              idUser: this.customer1Id,
              movementType: 'RESCUE_SALE',
              quantity: 12,
              stockQuantityBefore: 20,
              stockQuantityAfter: 8,
              appliedUnitPrice: '3.96',
              notes: 'Rescate FrescoHoy San Juan (-45%)',
              movementDate: daysAgoDate(1),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company2Id,
              idLot: lotByCode.get('LOT-CRO-SJ1')!.id,
              idUser: this.admin2Id,
              movementType: 'ENTRY',
              quantity: 14,
              stockQuantityBefore: 0,
              stockQuantityAfter: 14,
              appliedUnitPrice: '2.60',
              notes: 'Ingreso Croissants de Mantequilla',
              movementDate: daysAgoDate(4),
            },
            {
              operationId: randomUUID(),
              idCompany: this.company2Id,
              idLot: lotByCode.get('LOT-CRO-SJ1')!.id,
              idUser: this.customer1Id,
              movementType: 'RESCUE_SALE',
              quantity: 9,
              stockQuantityBefore: 14,
              stockQuantityAfter: 5,
              appliedUnitPrice: '2.40',
              notes: 'Rescate FrescoHoy San Juan (-60%)',
              movementDate: daysAgoDate(1),
            },
          ] as DeepPartial<InventoryMovementEntity>[]),
        );

        const buildWindow = (startH: number, endH: number) => {
          const start = new Date();
          start.setHours(startH, 0, 0, 0);
          const end = new Date();
          end.setHours(endH, 0, 0, 0);
          return { pickupStartTime: start, pickupEndTime: end };
        };

        const c1Window = buildWindow(16, 21);
        const c2Window = buildWindow(17, 21);

        const offers = await offerRepo.save(
          offerRepo.create([
            {
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-YOG-001')!.id,
              discountPercentage: 45,
              offerPrice: '3.58',
              unitsAtRisk: 4,
              pickupStartTime: c1Window.pickupStartTime,
              pickupEndTime: c1Window.pickupEndTime,
              isScheduleCustomized: false,
              isActive: true,
            },
            {
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-JUG-001')!.id,
              discountPercentage: 30,
              offerPrice: '5.60',
              unitsAtRisk: 8,
              pickupStartTime: c1Window.pickupStartTime,
              pickupEndTime: c1Window.pickupEndTime,
              isScheduleCustomized: false,
              isActive: true,
            },
            {
              idCompany: this.company1Id,
              idLot: lotByCode.get('LOT-MOZ-001')!.id,
              discountPercentage: 60,
              offerPrice: '2.20',
              unitsAtRisk: 6,
              pickupStartTime: c1Window.pickupStartTime,
              pickupEndTime: c1Window.pickupEndTime,
              isScheduleCustomized: false,
              isActive: true,
            },
            {
              idCompany: this.company2Id,
              idLot: lotByCode.get('LOT-PAN-SJ1')!.id,
              discountPercentage: 45,
              offerPrice: '3.96',
              unitsAtRisk: 8,
              pickupStartTime: c2Window.pickupStartTime,
              pickupEndTime: c2Window.pickupEndTime,
              isScheduleCustomized: false,
              isActive: true,
            },
            {
              idCompany: this.company2Id,
              idLot: lotByCode.get('LOT-CRO-SJ1')!.id,
              discountPercentage: 60,
              offerPrice: '2.40',
              unitsAtRisk: 5,
              pickupStartTime: c2Window.pickupStartTime,
              pickupEndTime: c2Window.pickupEndTime,
              isScheduleCustomized: false,
              isActive: true,
            },
          ] as DeepPartial<LiquidationOfferEntity>[]),
        );

        await seedCatalogDataIfNeeded();

        this.logger.log(
          `Seed completed: companies=${companies.length}, users=${users.length}, products=${products.length}, lots=${lots.length}, movements=${movements.length}, offers=${offers.length}`,
        );

        return {
          companies: companies.length,
          users: users.length,
          products: products.length,
          productUnits: await productUnitRepo.count(),
          lots: lots.length,
          movements: movements.length,
          offers: offers.length,
          categories: await categoryRepo.count(),
          units: await unitRepo.count(),
        };
      },
    );
  }
}
