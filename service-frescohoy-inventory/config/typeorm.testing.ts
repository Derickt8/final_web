import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { config as dotenvConfig } from 'dotenv';
import { DataSource } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';

const logger = new Logger('TYPEORM TESTING');
const environment = process.env.ENVIRONMENT || 'development';
const file = `.env.testing.${environment}`;
const envPath = path.resolve(process.cwd(), 'config', 'testing', file);

dotenvConfig({ path: envPath, override: false });
logger.log(`Loaded testing environment file: ${file}`);

const useSsl = process.env.POSTGRES_SSL === 'true';
const ssl = useSsl
  ? {
      rejectUnauthorized: true,
      ca: fs.readFileSync(
        process.env.POSTGRES_SSL_CA ??
          '/etc/letsencrypt/aws-rds-global-bundle.pem',
        'utf8',
      ),
    }
  : false;

export default new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST,
  port: Number(process.env.POSTGRES_PORT),
  username: process.env.POSTGRES_USERNAME,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  schema: process.env.POSTGRES_SCHEMA,
  ssl,
  entities: ['src/**/*.schema{.ts,.js}'],
  migrations: ['src/database/migrations/*{.ts,.js}'],
  migrationsTableName: 'migrations',
  synchronize: false,
  logging: false,
});
