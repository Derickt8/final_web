import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { SeedService } from './seed.service';

async function runSeed() {
  const logger = new Logger('RunSeed');
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const seedService = app.get(SeedService);
    const reset = process.argv.includes('--reset');
    const summary = await seedService.run(reset);
    logger.log(`Seeder finished: ${JSON.stringify(summary)}`);
  } finally {
    await app.close();
  }
}

void runSeed();
