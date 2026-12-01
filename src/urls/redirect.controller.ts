import { ApiTags, ApiOperation, ApiParam, ApiResponse, ApiNotFoundResponse, ApiBadRequestResponse, ApiInternalServerErrorResponse } from '@nestjs/swagger';
import { Controller, Get, Header, Param, Redirect, Req } from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import { UrlsService } from './urls.service';

@ApiTags('Redirecionamento')
@Controller()
export class RedirectController {
  constructor(private readonly urlsService: UrlsService) {}

  // O redirecionamento temporário não deve ser armazenado em cache.
  @Get(':code')
  @ApiOperation({ summary: 'Redirecionar para a URL original', description: 'Incrementa o contador de acessos GET. O navegador pode seguir o redirecionamento automaticamente.' })
  @ApiParam({ name: 'code', example: 'Abc_1234', schema: { type: 'string', pattern: '^[A-Za-z0-9_-]{8}$' } })
  @ApiResponse({ status: 302, description: 'Redirecionamento temporário.', headers: { Location: { schema: { type: 'string', format: 'uri' } }, 'Cache-Control': { schema: { type: 'string', example: 'no-store' } } } })
  @ApiNotFoundResponse({ description: 'Código inexistente ou inválido.' })
  @ApiBadRequestResponse({ description: 'Destino armazenado inválido.' })
  @ApiInternalServerErrorResponse({ description: 'Erro inesperado de persistência.' })
  @Header('Cache-Control', 'no-store')
  @Redirect(undefined, 302)
  async redirect(
    @Param('code') code: string,
    @Req() request: IncomingMessage,
  ): Promise<{ url: string; statusCode: number }> {
    // Requisições HEAD não representam cliques.
    const url = await this.urlsService.resolveRedirect(code, request.method !== 'HEAD');
    return { url, statusCode: 302 };
  }
}
