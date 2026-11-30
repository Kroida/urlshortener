import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const port = config.getOrThrow<number>('PORT');

  // Encerra os recursos do Nest e do banco ao finalizar a aplicação.
  app.enableShutdownHooks();

  // Nesta fase, a aplicação fica disponível apenas na máquina local.
  await app.listen(port, '127.0.0.1');
  Logger.log(`API disponível em http://127.0.0.1:${port}/api/health`, 'Bootstrap');
}

void bootstrap();
