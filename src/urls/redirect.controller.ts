import { Controller, Get, Header, Param, Redirect, Req } from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import { UrlsService } from './urls.service';

@Controller()
export class RedirectController {
  constructor(private readonly urlsService: UrlsService) {}

  // Redireciona diretamente pelo código encurtado.
  @Get(':code')
  @Header('Cache-Control', 'no-store')
  @Redirect(undefined, 302)
  async redirect(
    @Param('code') code: string,
    @Req() request: IncomingMessage,
  ): Promise<{ url: string; statusCode: number }> {

    const url = await this.urlsService.resolveRedirect(
      code,
      request.method !== 'HEAD'
    );

    return { url, statusCode: 302 };
  }
}