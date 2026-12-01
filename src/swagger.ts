import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('URL Shortener API')
    .setDescription('Encurtamento de URLs HTTP/HTTPS, consulta e redirecionamento. A execução desta versão é local.')
    .setVersion('1.0.0')
    .build();

  // Gera o contrato OpenAPI a partir dos controllers e DTOs.
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'docs-json' });
}
