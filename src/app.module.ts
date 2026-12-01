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
        PORT: Joi.number().integer().min(1).max(65535).default(80),
        // A URL base deve representar somente a origem HTTP(S) dos links.
        BASE_URL: Joi.string().uri({ scheme: ['http', 'https'] }).custom((value, helpers) => {
          const url = new URL(value);
          if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
            return helpers.error('any.invalid');
          }
          return value;
        }).required(),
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
export class AppModule {}
