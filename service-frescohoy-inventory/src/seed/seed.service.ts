import { Injectable, Logger } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { UserEntity } from '../modules/users/entities/user.entity';
import { CategoryEntity } from '../modules/categories/entities/category.entity';
import { DiscountRuleEntity } from '../modules/discount-rules/entities/discount-rule.entity';
import { InventoryEntity } from '../modules/inventory/entities/inventory.entity';
import { PaymentMethodEntity } from '../modules/payment-methods/entities/payment-method.entity';
import { ProductEntity } from '../modules/products/entities/product.entity';
import { SaleItemEntity } from '../modules/sales/entities/sale-item.entity';
import { SaleEntity } from '../modules/sales/entities/sale.entity';
import { UnitEntity } from '../modules/units/entities/unit.entity';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(private readonly dataSource: DataSource) {}

  async run(reset = false) {
    return this.dataSource.transaction(async (manager) => {
      const userRepo = manager.getRepository(UserEntity);
      const categoryRepo = manager.getRepository(CategoryEntity);
      const unitRepo = manager.getRepository(UnitEntity);
      const paymentRepo = manager.getRepository(PaymentMethodEntity);
      const productRepo = manager.getRepository(ProductEntity);
      const inventoryRepo = manager.getRepository(InventoryEntity);
      const ruleRepo = manager.getRepository(DiscountRuleEntity);

      if (reset) {
        await manager
          .getRepository(SaleItemEntity)
          .createQueryBuilder()
          .delete()
          .execute();
        await manager
          .getRepository(SaleEntity)
          .createQueryBuilder()
          .delete()
          .execute();
        await ruleRepo.createQueryBuilder().delete().execute();
        await inventoryRepo.createQueryBuilder().delete().execute();
        await productRepo.createQueryBuilder().delete().execute();
        await paymentRepo.createQueryBuilder().delete().execute();
        await unitRepo.createQueryBuilder().delete().execute();
        await categoryRepo.createQueryBuilder().delete().execute();
        await userRepo.createQueryBuilder().delete().execute();
      } else {
        const existingProducts = await productRepo.count();
        if (existingProducts > 0) {
          this.logger.log('Database already seeded; skipping.');
          return { skipped: true };
        }
      }

      const [adminPass, clientPass] = await Promise.all([
        bcrypt.hash('Admin123*', 10),
        bcrypt.hash('Cliente123*', 10),
      ]);

      await userRepo.save([
        userRepo.create({
          fullName: 'Administrador FrescoHoy',
          email: 'admin@frescohoy.com',
          passwordHash: adminPass,
          role: 'ADMIN',
        }),
        userRepo.create({
          fullName: 'Cliente Demo',
          email: 'cliente@frescohoy.com',
          passwordHash: clientPass,
          role: 'CUSTOMER',
        }),
      ]);

      const [lacteos, limpieza, bebidas] = await categoryRepo.save([
        categoryRepo.create({ name: 'Lácteos' }),
        categoryRepo.create({ name: 'Limpieza' }),
        categoryRepo.create({ name: 'Bebidas' }),
      ]);

      const [individual, caja, pack] = await unitRepo.save([
        unitRepo.create({ name: 'Individual' }),
        unitRepo.create({ name: 'Caja' }),
        unitRepo.create({ name: 'Pack' }),
      ]);

      const [efectivo, tarjeta] = await paymentRepo.save([
        paymentRepo.create({ name: 'Efectivo' }),
        paymentRepo.create({ name: 'Tarjeta' }),
        paymentRepo.create({ name: 'Transferencia' }),
      ]);

      const [leche, yogurt, detergente, bebidaCaja] = await productRepo.save([
        productRepo.create({
          name: 'Leche Entera 1L',
          description: 'Leche pasteurizada de vaca',
          price: '1.80',
          isPerishable: true,
          categoryId: lacteos.id,
          unitId: individual.id,
        }),
        productRepo.create({
          name: 'Yogurt Natural 500ml',
          description: 'Pack x4 unidades',
          price: '3.50',
          isPerishable: true,
          categoryId: lacteos.id,
          unitId: pack.id,
        }),
        productRepo.create({
          name: 'Detergente Líquido 2L',
          description: 'Limpieza multiusos concentrada',
          price: '6.00',
          isPerishable: false,
          categoryId: limpieza.id,
          unitId: individual.id,
        }),
        productRepo.create({
          name: 'Caja Bebida Energética x12',
          description: 'Caja cerrada de 12 latas',
          price: '10.00',
          isPerishable: true,
          categoryId: bebidas.id,
          unitId: caja.id,
        }),
      ]);

      await inventoryRepo.save([
        inventoryRepo.create({
          productId: leche.id,
          stock: 30,
          expirationDate: this.addDaysIso(2),
        }),
        inventoryRepo.create({
          productId: yogurt.id,
          stock: 20,
          expirationDate: this.addDaysIso(6),
        }),
        inventoryRepo.create({
          productId: detergente.id,
          stock: 40,
          expirationDate: null,
        }),
        inventoryRepo.create({
          productId: bebidaCaja.id,
          stock: 25,
          expirationDate: this.addDaysIso(20),
        }),
      ]);

      await ruleRepo.save([
        ruleRepo.create({
          name: 'Descuento pago en efectivo',
          discountPercent: '5.00',
          paymentMethodId: efectivo.id,
        }),
        ruleRepo.create({
          name: 'Promo productos de limpieza',
          discountPercent: '10.00',
          categoryId: limpieza.id,
        }),
        ruleRepo.create({
          name: 'Más de 3 cajas con tarjeta',
          discountPercent: '10.00',
          unitId: caja.id,
          paymentMethodId: tarjeta.id,
          minQuantity: 4,
        }),
        ruleRepo.create({
          name: 'Caducidad pronta (<= 3 días)',
          discountPercent: '40.00',
          maxDaysToExpire: 3,
        }),
        ruleRepo.create({
          name: 'Caducidad media (<= 7 días)',
          discountPercent: '20.00',
          maxDaysToExpire: 7,
        }),
      ]);

      return {
        skipped: false,
        users: 2,
        categories: 3,
        units: 3,
        paymentMethods: 3,
        products: 4,
        inventory: 4,
        discountRules: 5,
      };
    });
  }

  private addDaysIso(days: number): string {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }
}
