import { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { ConfigService } from '@nestjs/config';
import { IEnvironment } from '../interfaces/environment.interface';
export class TimeoutInterceptors implements NestInterceptor {
  constructor(private readonly configService: ConfigService) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<any>,
  ): Observable<any> | Promise<Observable<any>> {
    // Se configura para que espere maximo hasta 2 minutos
    return next
      .handle()
      .pipe(
        timeout(
          this.configService.get<IEnvironment>(
            'environments',
            {} as IEnvironment,
          ).api.timeout,
        ),
      );
  }
}
