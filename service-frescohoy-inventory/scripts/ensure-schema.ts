import { config as dotenvConfig } from 'dotenv';
import { Client } from 'pg';
import * as path from 'path';

async function ensureSchema() {
  dotenvConfig({ path: path.resolve(process.cwd(), '.env') });

  const schema = process.env.POSTGRES_SCHEMA || 'inventory';
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(schema)) {
    throw new Error(`Invalid schema name: ${schema}`);
  }

  const databaseUrl = process.env.DATABASE_URL || undefined;
  const useSsl =
    process.env.POSTGRES_SSL === 'true' ||
    (Boolean(databaseUrl) && process.env.POSTGRES_SSL !== 'false');

  const client = new Client({
    ...(databaseUrl
      ? { connectionString: databaseUrl }
      : {
          host: process.env.POSTGRES_HOST || 'localhost',
          port: Number(process.env.POSTGRES_PORT || 5436),
          user: process.env.POSTGRES_USERNAME || 'frescohoy_admin',
          password: process.env.POSTGRES_PASSWORD || 'frescohoy_secret_2026',
          database: process.env.POSTGRES_DB || 'frescohoy_db',
        }),
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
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
