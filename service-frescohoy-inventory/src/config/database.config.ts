import 'reflect-metadata';
import { config as dotenvConfig } from 'dotenv';
import { DataSource } from 'typeorm';
import * as fs from 'fs';

dotenvConfig({ path: '.env' });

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
  host: process.env.POSTGRES_HOST || 'localhost',
  port: Number(process.env.POSTGRES_PORT || 5436),
  username: process.env.POSTGRES_USERNAME || 'frescohoy_admin',
  password: process.env.POSTGRES_PASSWORD || 'frescohoy_secret_2026',
  database: process.env.POSTGRES_DB || 'frescohoy_db',
  schema: process.env.POSTGRES_SCHEMA || 'inventory',
  ssl,
  entities: ['src/**/*.entity{.ts,.js}'],
  migrations: ['src/database/migrations/*{.ts,.js}'],
  migrationsTableName: 'migrations',
  synchronize: false,
});
