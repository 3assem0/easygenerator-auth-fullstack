import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { createValidationPipe } from './common/validation/validation.pipe';
import type { EnvironmentVariables } from './config/env.validation';

export const API_PREFIX = 'api';

/**
 * Middleware and pipes shared by `main.ts` and the e2e tests, so the tests
 * exercise exactly the same request pipeline as production.
 */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);

  // Behind nginx/a load balancer, take the client IP from X-Forwarded-For (private
  // proxies only), otherwise rate limiting would count every user as the proxy's IP.
  (app.getHttpAdapter().getInstance() as { set(key: string, value: unknown): void }).set(
    'trust proxy',
    'loopback, uniquelocal',
  );
  app.setGlobalPrefix(API_PREFIX);
  app.use(helmet());
  app.use(cookieParser());
  app.useGlobalPipes(createValidationPipe());
  app.enableCors({
    origin: config
      .get('CORS_ORIGIN', { infer: true })
      .split(',')
      .map((origin) => origin.trim()),
    credentials: true, // allow the browser to send the auth cookie
  });
  app.enableShutdownHooks();
}
