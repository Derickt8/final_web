import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let errorResponse: unknown = {
      message: 'Internal server error',
    };

    if (exception instanceof HttpException) {
      const errorResponseOption = exception.getResponse();
      errorResponse =
        typeof errorResponseOption === 'string'
          ? { message: errorResponseOption }
          : errorResponseOption;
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
