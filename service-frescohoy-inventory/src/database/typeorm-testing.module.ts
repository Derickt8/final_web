import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as path from 'path';
import configurations from '../../config/configurations';
import { IEnvironment } from '../common/interfaces/environment.interface';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configurations],
      envFilePath: [
        path.resolve(
          process.cwd(),
          `config/testing/.env.testing.${process.env.ENVIRONMENT || 'development'}`,
        ),
      ],
    }),
    TypeOrmModule.forRootAsync({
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
          autoLoadEntities: true,
          synchronize: false,
          logging: ['error'],
        };
      },
      inject: [ConfigService],
    }),
  ],
})
export class TypeOrmTestingModule {}
