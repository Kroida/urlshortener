import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import Joi from 'joi';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { UrlsModule } from './urls/urls.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Valida as variáveis de ambiente antes de iniciar a aplicação.
      validationSchema: Joi.object({
        PORT: Joi.number().integer().min(1).max(65535).default(3000),
        BASE_URL: Joi.string()
          .uri({ scheme: ['http', 'https'] })
          .required(),
        DB_HOST: Joi.string().default('127.0.0.1'),
        DB_PORT: Joi.number().integer().min(1).max(65535).default(3306),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().allow('').required(),
        DB_DATABASE: Joi.string().required(),
      }),
    }),
    DatabaseModule,
    HealthModule,
    UrlsModule,
  ],
})
export class AppModule { }
