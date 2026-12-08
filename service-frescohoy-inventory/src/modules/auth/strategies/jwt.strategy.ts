import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { IEnvironment } from '../../../common/interfaces/environment.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    const env = configService.get<IEnvironment>('environments');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: env?.jwt.secret || 'dev-jwt-secret-frescohoy-2026',
    });
  }

  validate(payload: Record<string, unknown>) {
    return payload;
  }
}
