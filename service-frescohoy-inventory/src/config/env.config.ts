import { registerAs } from '@nestjs/config';

function parseCorsOrigins(raw?: string, appUrl?: string): string[] {
  const defaults = [
    'http://localhost:4200',
    'http://localhost:3873',
    'http://127.0.0.1:4200',
    'http://127.0.0.1:3873',
    'http://localhost:3110',
  ];

  let origins: string[] = defaults;
  if (raw && raw.trim()) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      origins = JSON.parse(trimmed) as string[];
    } else {
      origins = trimmed
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean);
    }
  }

  if (appUrl && !origins.includes(appUrl)) {
    origins.push(appUrl);
  }
  return origins;
}

export default registerAs('environments', () => {
  const rawAppUrl = (process.env.APP_URL || 'http://localhost:4200').trim();
  const normalizedAppUrl =
    !/^https?:\/\//i.test(rawAppUrl) &&
    !rawAppUrl.includes('.') &&
    !rawAppUrl.startsWith('localhost')
      ? `${rawAppUrl}.onrender.com`
      : rawAppUrl;
  const appUrl = /^https?:\/\//i.test(normalizedAppUrl)
    ? normalizedAppUrl
    : `https://${normalizedAppUrl}`;
  const databaseUrl = process.env.DATABASE_URL || undefined;
  const ssl =
    process.env.POSTGRES_SSL === 'true' ||
    (Boolean(databaseUrl) && process.env.POSTGRES_SSL !== 'false');

  return {
    api: {
      port: parseInt(process.env.PORT || process.env.API_PORT || '3110', 10),
      timeout: parseInt(process.env.API_TIMEOUT || '120000', 10),
      appUrl,
      corsAllowedOrigins: parseCorsOrigins(
        process.env.CORS_ALLOWED_ORIGINS,
        appUrl,
      ),
    },
    jwt: {
      salt: Number(process.env.SALT_PASSWORD || 10),
      secret: process.env.JWT_SECRET || 'dev-jwt-secret-frescohoy-2026',
      expiresIn: Number(process.env.EXPIRES_IN || 28800),
    },
    databases: {
      postgres: {
        url: databaseUrl,
        host: process.env.POSTGRES_HOST || 'localhost',
        port: Number(process.env.POSTGRES_PORT || 5436),
        username: process.env.POSTGRES_USERNAME || 'frescohoy_admin',
        password: process.env.POSTGRES_PASSWORD || 'frescohoy_secret_2026',
        database: process.env.POSTGRES_DB || 'frescohoy_db',
        schema: process.env.POSTGRES_SCHEMA || 'inventory',
        ssl,
      },
    },
  };
});
