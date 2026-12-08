import { config as dotenvConfig } from 'dotenv';
import { Client } from 'pg';
import * as path from 'path';

async function ensureSchema() {
  const environment = process.env.ENVIRONMENT || 'development';
  const isTesting = process.env.MODE === 'testing';
  const folder = isTesting ? 'testing' : 'environment';
  const file = isTesting
    ? `.env.testing.${environment}`
    : `.env.${environment}`;

  dotenvConfig({ path: path.resolve(process.cwd(), 'config', folder, file) });

  const schema = process.env.POSTGRES_SCHEMA || 'inventory';
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(schema)) {
    throw new Error(`Invalid schema name: ${schema}`);
  }

  const client = new Client({
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    user: process.env.POSTGRES_USERNAME,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  });

  await client.connect();
  try {
    await client.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);
    await client.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
  } finally {
    await client.end();
  }
}

void ensureSchema().catch((error: unknown) => {
  console.error('Failed to ensure database schema:', error);
  process.exit(1);
});
