import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { IEnvironment } from './common/types/environment.type';
import envConfig from './config/env.config';
import { AuthModule } from './modules/auth/auth.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { DiscountRulesModule } from './modules/discount-rules/discount-rules.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { PaymentMethodsModule } from './modules/payment-methods/payment-methods.module';
import { ProductsModule } from './modules/products/products.module';
import { SalesModule } from './modules/sales/sales.module';
import { UnitsModule } from './modules/units/units.module';
import { UsersModule } from './modules/users/users.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
      load: [envConfig],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const db = configService.get<IEnvironment>(
          'environments',
          {} as IEnvironment,
        ).databases.postgres;
        return {
          type: 'postgres',
          ...(db.url
            ? { url: db.url }
            : {
                host: db.host,
                port: db.port,
                username: db.username,
                password: db.password,
                database: db.database,
              }),
          schema: db.schema,
          ssl: db.ssl ? { rejectUnauthorized: false } : false,
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          synchronize: false,
          logging:
            process.env.ENVIRONMENT !== 'production' &&
            process.env.NODE_ENV !== 'production'
              ? ['error', 'warn']
              : ['error'],
        };
      },
    }),
    AuthModule,
    UsersModule,
    CategoriesModule,
    UnitsModule,
    PaymentMethodsModule,
    ProductsModule,
    InventoryModule,
    DiscountRulesModule,
    SalesModule,
    SeedModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
