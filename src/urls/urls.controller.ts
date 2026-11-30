import { Body, Controller, Get, Param, Post, ValidationPipe } from '@nestjs/common';
import { CreateUrlDto } from './dto/create-url.dto';
import { UrlResponseDto } from './dto/url-response.dto';
import { UrlsService } from './urls.service';

@Controller('api/urls')
export class UrlsController {
  constructor(private readonly urlsService: UrlsService) {}

  @Post()
  create(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    dto: CreateUrlDto,
  ): Promise<UrlResponseDto> {
    return this.urlsService.create(dto);
  }

  @Get(':code')
  findByCode(@Param('code') code: string): Promise<UrlResponseDto> {
    return this.urlsService.findByCode(code);
  }
}
