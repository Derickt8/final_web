import { registerAs } from '@nestjs/config';

export default registerAs('environments', () => ({
  api: {
    port: parseInt(process.env.API_PORT || '3110', 10),
    timeout: parseInt(process.env.API_TIMEOUT || '120000', 10),
    appUrl: process.env.APP_URL || 'http://localhost:4200',
    privateKey: process.env.PRIVATE_KEY_SSL || '',
    certificateSsl: process.env.CERTIFICATE_SSL || '',
    corsAllowedOrigins: JSON.parse(
      process.env.CORS_ALLOWED_ORIGINS ||
        '["http://localhost:4200","http://localhost:3873","http://127.0.0.1:4200","http://127.0.0.1:3873","http://localhost:3110"]',
    ) as string[],
  },
  jwt: {
    salt: Number(process.env.SALT_PASSWORD || 10),
    secret: process.env.JWT_SECRET || 'dev-jwt-secret-frescohoy-2026',
    expiresIn: Number(process.env.EXPIRES_IN || 28800),
  },
  databases: {
    postgres: {
      dialect: process.env.POSTGRES_DIALECT || 'postgres',
      host: process.env.POSTGRES_HOST || 'localhost',
      port: Number(process.env.POSTGRES_PORT || 5436),
      username: process.env.POSTGRES_USERNAME || 'frescohoy_admin',
      password: process.env.POSTGRES_PASSWORD || 'frescohoy_secret_2026',
      database: process.env.POSTGRES_DB || 'frescohoy_db',
      schema: process.env.POSTGRES_SCHEMA || 'inventory',
      activeSsl: process.env.POSTGRES_SSL || 'false',
      caSsl: process.env.POSTGRES_SSL_CA || '',
    },
  },
  settings: {
    defaultCompanyId:
      process.env.DEFAULT_COMPANY_ID ||
      '21762119-c2d8-4ada-bdca-46f3c8f30f92',
    defaultCustomerId:
      process.env.DEFAULT_CUSTOMER_ID ||
      '91762119-c2d8-4ada-bdca-46f3c8f30f99',
  },
}));
