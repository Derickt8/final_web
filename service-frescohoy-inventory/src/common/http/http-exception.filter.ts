import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorResponse: unknown = {
      message: 'Internal server error',
    };

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const errorResponseOption = exception.getResponse();
      errorResponse =
        typeof errorResponseOption === 'string'
          ? { message: errorResponseOption }
          : errorResponseOption;
    } else if (exception instanceof QueryFailedError) {
      const code = (exception.driverError as { code?: string } | undefined)
        ?.code;
      if (code === '23503' || code === '23001') {
        status = HttpStatus.CONFLICT;
        errorResponse = {
          message:
            'No se puede eliminar o modificar el registro porque está siendo utilizado por otros registros.',
        };
      } else if (code === '23505') {
        status = HttpStatus.CONFLICT;
        errorResponse = {
          message: 'Ya existe un registro con ese valor único.',
        };
      } else {
        errorResponse = { message: exception.message, status };
      }
    } else if (exception instanceof Error) {
      errorResponse = { message: exception.message, status };
    } else {
      errorResponse = { message: String(exception), status };
    }

    this.logger.error(
      `Status ${status} Error: ${JSON.stringify(errorResponse)}`,
    );

    response.status(status).json({
      time: new Date().toISOString(),
      path: request.url,
      error: errorResponse,
    });
  }
}
