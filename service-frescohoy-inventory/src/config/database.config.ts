import 'reflect-metadata';
import { config as dotenvConfig } from 'dotenv';
import { DataSource } from 'typeorm';

dotenvConfig({ path: '.env' });

export default new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: Number(process.env.POSTGRES_PORT || 5436),
  username: process.env.POSTGRES_USERNAME || 'frescohoy_admin',
  password: process.env.POSTGRES_PASSWORD || 'frescohoy_secret_2026',
  database: process.env.POSTGRES_DB || 'frescohoy_db',
  schema: process.env.POSTGRES_SCHEMA || 'inventory',
  entities: ['src/**/*.entity{.ts,.js}'],
  migrations: ['src/database/migrations/*{.ts,.js}'],
  migrationsTableName: 'migrations',
  synchronize: false,
});
