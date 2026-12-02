import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

export interface ErrorResponseBody {
  statusCode: number;
  error: string;
  message: string;
  /** Field-level validation messages, keyed by field name. */
  errors?: Record<string, string[]>;
  path: string;
  timestamp: string;
}

/**
 * One error shape for every failure. Expected HTTP errors pass through with
 * their message; anything unexpected is logged with its stack and returned as
 * a generic 500 so internals never leak to the client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const body: ErrorResponseBody = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Something went wrong. Please try again later.',
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      body.statusCode = status;
      body.error = HttpStatus[status] ?? exception.name;

      if (typeof res === 'string') {
        body.message = res;
      } else {
        const r = res as { message?: string | string[]; errors?: Record<string, string[]> };
        body.message = Array.isArray(r.message)
          ? r.message.join(', ')
          : (r.message ?? body.message);
        if (r.errors) body.errors = r.errors;
      }

      if (status >= 500) this.logger.error(exception.message, exception.stack);
    } else {
      this.logger.error(
        exception instanceof Error ? exception.message : String(exception),
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(body.statusCode).json(body);
  }
}
