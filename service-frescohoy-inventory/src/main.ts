import {
  BadRequestException,
  INestApplication,
  Logger,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as bodyParser from 'body-parser';
import { NextFunction, Request, Response } from 'express';
import { I18nMiddleware } from 'nestjs-i18n';
import { AppModule } from './app.module';
import { AllExceptionFilter } from './common/filters/http-exception.filter';
import { TimeoutInterceptors } from './common/interceptors/timeout.interceptors';
import { IEnvironment } from './common/interfaces/environment.interface';

async function bootstrap() {
  const logger = new Logger('FrescoHoy Inventory Backend');
  const environment = process.env.ENVIRONMENT || 'development';
  const app: INestApplication = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const setupApi = configService.get<IEnvironment>(
    'environments',
    {} as IEnvironment,
  )?.api;

  if (!setupApi?.port) {
    throw new Error('API port is not configured');
  }

  const corsAllowedOrigins = setupApi.corsAllowedOrigins;
  if (!Array.isArray(corsAllowedOrigins) || corsAllowedOrigins.length === 0) {
    throw new Error(`CORS_ALLOWED_ORIGINS cannot be empty for ${environment}`);
  }
  if (corsAllowedOrigins.includes('*')) {
    throw new Error('Wildcard (*) is not allowed in CORS_ALLOWED_ORIGINS');
  }

  const allowedCorsOrigins = corsAllowedOrigins
    .filter((origin): origin is string => typeof origin === 'string')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  logger.log(`CORS allowed origins: ${allowedCorsOrigins.join(', ')}`);

  app.use(bodyParser.json({ limit: '50mb' }));
  app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.get('origin');
    if (!origin) {
      return next();
    }
    if (!allowedCorsOrigins.includes(origin)) {
      logger.warn(
        `Request blocked - Origin not allowed: ${origin} - ${req.method} ${req.originalUrl}`,
      );
      return res.status(403).json({
        statusCode: 403,
        error: 'Forbidden',
        message: 'Origin not allowed',
      });
    }
    next();
  });

  app.enableCors({
    origin: allowedCorsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept'],
    credentials: false,
    maxAge: 86400,
  });

  app.useGlobalInterceptors(new TimeoutInterceptors(configService));
  app.useGlobalFilters(new AllExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: true },
      exceptionFactory: (errors) => {
        const messages = errors.map((err) => {
          const constraints = err.constraints
            ? Object.values(err.constraints)
            : [];
          return constraints[0] || 'Validation failed';
        });
        return new BadRequestException({
          message: messages.length === 1 ? messages[0] : messages,
          error: 'Bad Request',
          statusCode: 400,
        });
      },
    }),
  );

  const options = new DocumentBuilder()
    .setTitle('FrescoHoy Inventory API')
    .setDescription(
      'API transaccional de inventario perecedero por caducidad (FEFO) y rescate dinámico anti-merma FrescoHoy.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Ingresar token JWT',
        in: 'header',
      },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, options);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { filter: true },
  });

  app.use(I18nMiddleware);

  await app.listen(setupApi.port);
  logger.log(`Application running in ${environment} on ${await app.getUrl()}`);
}

void bootstrap();
