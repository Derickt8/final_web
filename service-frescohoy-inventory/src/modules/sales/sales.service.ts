import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import BigNumber from 'bignumber.js';
import { DataSource, Repository } from 'typeorm';
import { DiscountRuleEntity } from '../discount-rules/entities/discount-rule.entity';
import { InventoryEntity } from '../inventory/entities/inventory.entity';
import { InventoryService } from '../inventory/inventory.service';
import { PaymentMethodEntity } from '../payment-methods/entities/payment-method.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SaleItemEntity } from './entities/sale-item.entity';
import { SaleEntity } from './entities/sale.entity';

export type SalePreviewItem = {
  inventoryId: string;
  productName: string;
  unitName: string;
  categoryName: string;
  quantity: number;
  unitPrice: string;
  daysToExpire: number | null;
  discountPercent: string;
  discountApplied: string;
  lineTotal: string;
  appliedRuleName: string | null;
};

export type SalePreviewResult = {
  paymentMethod: { id: string; name: string };
  subtotal: string;
  totalDiscount: string;
  total: string;
  items: SalePreviewItem[];
};

@Injectable()
export class SalesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(SaleEntity)
    private readonly saleRepository: Repository<SaleEntity>,
    @InjectRepository(InventoryEntity)
    private readonly inventoryRepository: Repository<InventoryEntity>,
    @InjectRepository(PaymentMethodEntity)
    private readonly paymentMethodRepository: Repository<PaymentMethodEntity>,
    @InjectRepository(DiscountRuleEntity)
    private readonly discountRuleRepository: Repository<DiscountRuleEntity>,
    private readonly inventoryService: InventoryService,
  ) {}

  async previewSale(dto: CreateSaleDto): Promise<SalePreviewResult> {
    const paymentMethod = await this.paymentMethodRepository.findOneBy({
      id: dto.paymentMethodId,
      isActive: true,
    });
    if (!paymentMethod) {
      throw new NotFoundException('Método de pago no válido o inactivo.');
    }

    const rules = await this.discountRuleRepository.find({
      where: { isActive: true },
    });

    let subtotal = new BigNumber(0);
    let totalDiscount = new BigNumber(0);
    const previewItems: SalePreviewItem[] = [];

    for (const item of dto.items) {
      const inv = await this.inventoryRepository.findOne({
        where: { id: item.inventoryId },
        relations: { product: { category: true, unit: true } },
      });
      if (!inv) {
        throw new NotFoundException(
          `Registro de inventario ${item.inventoryId} no encontrado.`,
        );
      }

      const daysToExpire = this.inventoryService.computeDaysToExpire(
        inv.expirationDate,
      );
      this.assertSellable(inv, item.quantity, daysToExpire);

      const { discountPercent, appliedRuleName } = this.evaluateBestRule(
        rules,
        {
          paymentMethodId: paymentMethod.id,
          categoryId: inv.product.categoryId,
          unitId: inv.product.unitId,
          quantity: item.quantity,
          daysToExpire,
        },
      );

      const amounts = this.calculateLineAmounts(
        inv.product.price,
        item.quantity,
        discountPercent,
      );

      subtotal = subtotal.plus(amounts.itemSubtotal);
      totalDiscount = totalDiscount.plus(amounts.itemDiscount);

      previewItems.push({
        inventoryId: inv.id,
        productName: inv.product.name,
        unitName: inv.product.unit.name,
        categoryName: inv.product.category.name,
        quantity: item.quantity,
        unitPrice: amounts.unitPrice.toFixed(2),
        daysToExpire,
        discountPercent: discountPercent.toFixed(2),
        discountApplied: amounts.itemDiscount.toFixed(2),
        lineTotal: amounts.lineTotal.toFixed(2),
        appliedRuleName,
      });
    }

    const total = BigNumber.max(subtotal.minus(totalDiscount), 0).decimalPlaces(
      2,
      BigNumber.ROUND_HALF_UP,
    );

    return {
      paymentMethod: { id: paymentMethod.id, name: paymentMethod.name },
      subtotal: subtotal.toFixed(2),
      totalDiscount: totalDiscount.toFixed(2),
      total: total.toFixed(2),
      items: previewItems,
    };
  }

  async createSale(dto: CreateSaleDto, userId: string): Promise<SaleEntity> {
    const savedId = await this.dataSource.transaction(async (manager) => {
      const paymentRepo = manager.getRepository(PaymentMethodEntity);
      const ruleRepo = manager.getRepository(DiscountRuleEntity);
      const invRepo = manager.getRepository(InventoryEntity);
      const saleRepo = manager.getRepository(SaleEntity);

      const paymentMethod = await paymentRepo.findOneBy({
        id: dto.paymentMethodId,
        isActive: true,
      });
      if (!paymentMethod) {
        throw new NotFoundException('Método de pago no válido o inactivo.');
      }

      const rules = await ruleRepo.find({ where: { isActive: true } });

      let subtotal = new BigNumber(0);
      let totalDiscount = new BigNumber(0);
      const saleItems: Partial<SaleItemEntity>[] = [];

      for (const item of dto.items) {
        const inv = await invRepo
          .createQueryBuilder('inv')
          .innerJoinAndSelect('inv.product', 'product')
          .innerJoinAndSelect('product.category', 'category')
          .innerJoinAndSelect('product.unit', 'unit')
          .setLock('pessimistic_write', undefined, ['inv'])
          .where('inv.id = :id', { id: item.inventoryId })
          .getOne();

        if (!inv) {
          throw new NotFoundException(
            `Registro de inventario ${item.inventoryId} no encontrado.`,
          );
        }

        const daysToExpire = this.inventoryService.computeDaysToExpire(
          inv.expirationDate,
        );
        this.assertSellable(inv, item.quantity, daysToExpire);

        const { discountPercent } = this.evaluateBestRule(rules, {
          paymentMethodId: paymentMethod.id,
          categoryId: inv.product.categoryId,
          unitId: inv.product.unitId,
          quantity: item.quantity,
          daysToExpire,
        });

        const amounts = this.calculateLineAmounts(
          inv.product.price,
          item.quantity,
          discountPercent,
        );

        subtotal = subtotal.plus(amounts.itemSubtotal);
        totalDiscount = totalDiscount.plus(amounts.itemDiscount);

        inv.stock -= item.quantity;
        await invRepo.save(inv);

        saleItems.push({
          inventoryId: inv.id,
          quantity: item.quantity,
          unitPrice: amounts.unitPrice.toFixed(2),
          discountPercent: discountPercent.toFixed(2),
          discountApplied: amounts.itemDiscount.toFixed(2),
          lineTotal: amounts.lineTotal.toFixed(2),
        });
      }

      const total = BigNumber.max(
        subtotal.minus(totalDiscount),
        0,
      ).decimalPlaces(2, BigNumber.ROUND_HALF_UP);

      const sale = saleRepo.create({
        paymentMethodId: paymentMethod.id,
        userId,
        subtotal: subtotal.toFixed(2),
        totalDiscount: totalDiscount.toFixed(2),
        total: total.toFixed(2),
        items: saleItems as SaleItemEntity[],
      });

      const saved = await saleRepo.save(sale);
      return saved.id;
    });

    return this.findOne(savedId);
  }

  findAll(): Promise<SaleEntity[]> {
    return this.saleRepository.find({
      relations: {
        paymentMethod: true,
        user: true,
        items: { inventory: { product: true } },
      },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<SaleEntity> {
    const sale = await this.saleRepository.findOne({
      where: { id },
      relations: {
        paymentMethod: true,
        user: true,
        items: { inventory: { product: true } },
      },
    });
    if (!sale) {
      throw new NotFoundException(`No se encontró la venta con ID ${id}.`);
    }
    return sale;
  }

  private assertSellable(
    inv: InventoryEntity,
    quantity: number,
    daysToExpire: number | null,
  ): void {
    if (daysToExpire !== null && daysToExpire <= 0) {
      throw new BadRequestException(
        `El lote de "${inv.product.name}" está vencido y no se puede vender.`,
      );
    }
    if (inv.stock < quantity) {
      throw new BadRequestException(
        `Stock insuficiente para "${inv.product.name}". Disponible: ${inv.stock}, Solicitado: ${quantity}.`,
      );
    }
  }

  private calculateLineAmounts(
    rawUnitPrice: string,
    quantity: number,
    discountPercent: number,
  ): {
    unitPrice: BigNumber;
    itemSubtotal: BigNumber;
    itemDiscount: BigNumber;
    lineTotal: BigNumber;
  } {
    const unitPrice = new BigNumber(rawUnitPrice).decimalPlaces(
      2,
      BigNumber.ROUND_HALF_UP,
    );
    const itemSubtotal = unitPrice
      .times(quantity)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
    const itemDiscount = itemSubtotal
      .times(new BigNumber(discountPercent).dividedBy(100))
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
    const lineTotal = BigNumber.max(
      itemSubtotal.minus(itemDiscount),
      0,
    ).decimalPlaces(2, BigNumber.ROUND_HALF_UP);

    return { unitPrice, itemSubtotal, itemDiscount, lineTotal };
  }

  private evaluateBestRule(
    rules: DiscountRuleEntity[],
    ctx: {
      paymentMethodId: string;
      categoryId: string;
      unitId: string;
      quantity: number;
      daysToExpire: number | null;
    },
  ): { discountPercent: number; appliedRuleName: string | null } {
    let bestPercent = new BigNumber(0);
    let appliedRuleName: string | null = null;

    rules.forEach((rule) => {
      if (
        rule.paymentMethodId &&
        rule.paymentMethodId !== ctx.paymentMethodId
      ) {
        return;
      }
      if (rule.categoryId && rule.categoryId !== ctx.categoryId) {
        return;
      }
      if (rule.unitId && rule.unitId !== ctx.unitId) {
        return;
      }
      if (rule.minQuantity !== null && ctx.quantity < rule.minQuantity) {
        return;
      }
      if (
        rule.maxDaysToExpire !== null &&
        (ctx.daysToExpire === null || ctx.daysToExpire > rule.maxDaysToExpire)
      ) {
        return;
      }

      const percent = new BigNumber(rule.discountPercent);
      if (percent.isGreaterThan(bestPercent)) {
        bestPercent = percent;
        appliedRuleName = rule.name;
      }
    });

    return {
      discountPercent: bestPercent.toNumber(),
      appliedRuleName,
    };
  }
}
