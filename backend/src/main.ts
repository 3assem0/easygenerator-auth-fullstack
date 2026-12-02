import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { API_PREFIX, configureApp } from './app.setup';
import { AUTH_COOKIE_NAME } from './auth/auth.constants';
import type { EnvironmentVariables } from './config/env.validation';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Easygenerator Auth API')
    .setDescription('Sign up, sign in and a protected profile endpoint.')
    .setVersion('1.0.0')
    .addCookieAuth(AUTH_COOKIE_NAME)
    .build();
  SwaggerModule.setup(`${API_PREFIX}/docs`, app, SwaggerModule.createDocument(app, swaggerConfig));

  const config = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);
  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  app
    .get(Logger)
    .log(`API listening on http://localhost:${port}/${API_PREFIX} (docs: /${API_PREFIX}/docs)`);
}

void bootstrap();
