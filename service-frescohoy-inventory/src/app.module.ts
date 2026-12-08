import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { I18nModule, QueryResolver } from 'nestjs-i18n';
import configurations from '../config/configurations';
import { AppController } from './app.controller';
import { AuthModule } from './modules/auth/auth.module';
import { CategoriesModule } from './modules/inventory/categories/categories.module';
import { IEnvironment } from './common/interfaces/environment.interface';
import { CoreInventoryModule } from './modules/inventory/core-inventory/core-inventory.module';
import { InventoryLotsModule } from './modules/inventory/inventory-lots/inventory-lots.module';
import { InventoryMovementsModule } from './modules/inventory/inventory-movements/inventory-movements.module';
import { ProductUnitsModule } from './modules/inventory/product-units/product-units.module';
import { ProductsModule } from './modules/inventory/products/products.module';
import { SeedModule } from './seed/seed.module';
import { UnitsModule } from './modules/administration/unit/units.module';

@Module({
  imports: [
    PassportModule,
    I18nModule.forRoot({
      fallbackLanguage: 'es',
      loaderOptions: {
        path: 'locales/',
        watch: false,
      },
      resolvers: [new QueryResolver(['lang'])],
    }),
    ConfigModule.forRoot({
      envFilePath: (() => {
        const envFileMapping: Record<string, string> = {
          staging: 'config/environment/.env.staging',
          development: 'config/environment/.env.development',
          production: 'config/environment/.env.production',
        };
        const environment = process.env.ENVIRONMENT || 'development';
        return (
          envFileMapping[environment] || 'config/environment/.env.development'
        );
      })(),
      isGlobal: true,
      load: [configurations],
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
          host: db.host,
          port: db.port,
          username: db.username,
          password: db.password,
          database: db.database,
          schema: db.schema,
          entities: [__dirname + '/**/*.schema{.ts,.js}'],
          migrations: ['dist/database/migrations/*.js'],
          synchronize: false,
          logging:
            process.env.ENVIRONMENT !== 'production'
              ? ['error', 'warn']
              : ['error'],
        };
      },
    }),
    AuthModule,
    CategoriesModule,
    UnitsModule,
    ProductsModule,
    ProductUnitsModule,
    InventoryLotsModule,
    InventoryMovementsModule,
    CoreInventoryModule,
    SeedModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
