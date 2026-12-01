import 'reflect-metadata';
import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureSwagger } from './swagger';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const port = config.getOrThrow<number>('PORT');

  // Serve a interface e a API na mesma origem, sem configuração de CORS.
  app.useStaticAssets(join(__dirname, '..', 'public'));

  // Registra a documentação antes das rotas HTTP, evitando conflito com /:code.
  configureSwagger(app);

  // Encerra os recursos do Nest e do banco ao finalizar a aplicação.
  app.enableShutdownHooks();

  // Nesta fase, a aplicação fica disponível apenas na máquina local.
  await app.listen(port, '127.0.0.1');
  const baseUrl = new URL(config.getOrThrow<string>('BASE_URL')).origin;
  Logger.log(`Interface disponível em ${baseUrl}/`, 'Bootstrap');
  Logger.log(`API disponível em ${baseUrl}/api/health`, 'Bootstrap');
  Logger.log(`Swagger disponível em ${baseUrl}/docs`, 'Bootstrap');
}

void bootstrap();
