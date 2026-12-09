import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyEntity } from '../modules/auth/entities/company.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyEntity])],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
