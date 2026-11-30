import { Controller, Get, Header, Param, Redirect, Req } from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import { UrlsService } from './urls.service';

@Controller('r')
export class RedirectController {
  constructor(private readonly urlsService: UrlsService) {}

  // O redirecionamento temporário não deve ser armazenado em cache.
  @Get(':code')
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
