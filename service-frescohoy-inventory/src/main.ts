import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionFilter } from './common/http/http-exception.filter';
import { TimeoutInterceptors } from './common/http/timeout.interceptor';
import { IEnvironment } from './common/types/environment.type';

async function bootstrap() {
  const logger = new Logger('FrescoHoy Backend');
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const setupApi = configService.get<IEnvironment>(
    'environments',
    {} as IEnvironment,
  ).api;

  app.enableCors({
    origin: setupApi.corsAllowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept'],
  });

  app.useGlobalInterceptors(new TimeoutInterceptors(configService));
  app.useGlobalFilters(new AllExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('FrescoHoy API')
    .setDescription(
      'API de inventario, caducidad, reglas de descuento y ventas FrescoHoy.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(setupApi.port);
  logger.log(`Backend corriendo en ${await app.getUrl()}/api/docs`);
}

void bootstrap();
