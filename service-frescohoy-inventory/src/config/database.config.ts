import 'reflect-metadata';
import { config as dotenvConfig } from 'dotenv';
import { DataSource } from 'typeorm';

dotenvConfig({ path: '.env' });

const databaseUrl = process.env.DATABASE_URL || undefined;
const useSsl =
  process.env.POSTGRES_SSL === 'true' ||
  (Boolean(databaseUrl) && process.env.POSTGRES_SSL !== 'false');

export default new DataSource({
  type: 'postgres',
  ...(databaseUrl
    ? { url: databaseUrl }
    : {
        host: process.env.POSTGRES_HOST || 'localhost',
        port: Number(process.env.POSTGRES_PORT || 5436),
        username: process.env.POSTGRES_USERNAME || 'frescohoy_admin',
        password: process.env.POSTGRES_PASSWORD || 'frescohoy_secret_2026',
        database: process.env.POSTGRES_DB || 'frescohoy_db',
      }),
  schema: process.env.POSTGRES_SCHEMA || 'inventory',
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
  migrationsTableName: 'migrations',
  synchronize: false,
});
