import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IEnvironment } from '../../common/interfaces/environment.interface';
import { CompanySchema } from './schemas/company.schema';
import { UserSchema } from './schemas/user.schema';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CustomAuthGuards } from './guards/custom-auth.guards';
import { RolesGuard } from './guards/roles.guard';
import { JwtStrategy } from './strategies/jwt.strategy';

@Global()
@Module({
  imports: [
    PassportModule,
    TypeOrmModule.forFeature([UserSchema, CompanySchema]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService): JwtModuleOptions => {
        const env = configService.get<IEnvironment>('environments');
        return {
          secret: env?.jwt.secret || 'dev-jwt-secret-frescohoy-2026',
          signOptions: {
            audience: env?.api.appUrl || 'http://localhost:4200',
            expiresIn: env?.jwt.expiresIn || 28800,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    {
      provide: APP_GUARD,
      useClass: CustomAuthGuards,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
