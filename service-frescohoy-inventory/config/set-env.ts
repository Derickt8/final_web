import { Logger } from '@nestjs/common';
import { config as dotenvConfig } from 'dotenv';
import * as path from 'path';

const logger = new Logger('ENV LOADER');
const isCI = process.env.CI === 'true';
const isTesting = process.env.MODE === 'testing';

if (isCI) {
  logger.log(
    'CI environment detected: using injected process environment variables.',
  );
} else {
  const environment = process.env.ENVIRONMENT;
  if (!environment) {
    throw new Error(
      'ENVIRONMENT is not defined. Use development, staging, or production.',
    );
  }
  const file = isTesting
    ? `.env.testing.${environment}`
    : `.env.${environment}`;
  const folder = isTesting ? 'testing' : 'environment';
  const envPath = path.resolve(process.cwd(), 'config', folder, file);
  logger.log(`Loading environment file: ${envPath}`);
  const result = dotenvConfig({ path: envPath, override: false });
  if (result.error) {
    logger.error(`Unable to load environment file: ${envPath}`);
    throw new Error(`Unable to load environment file: ${envPath}`);
  }
  logger.log(`Environment file loaded: ${file}`);
}
