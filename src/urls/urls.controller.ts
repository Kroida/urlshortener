import { ApiTags, ApiOperation, ApiCreatedResponse, ApiOkResponse, ApiBadRequestResponse, ApiNotFoundResponse, ApiConflictResponse, ApiInternalServerErrorResponse, ApiParam } from '@nestjs/swagger';
import { Body, Controller, Get, Header, Param, Post, ValidationPipe } from '@nestjs/common';
import { CreateUrlDto } from './dto/create-url.dto';
import { UrlResponseDto } from './dto/url-response.dto';
import { UrlsService } from './urls.service';

@ApiTags('URLs')
@ApiInternalServerErrorResponse({ description: 'Erro inesperado de persistência.' })
@Controller('api/urls')
export class UrlsController {
  constructor(private readonly urlsService: UrlsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar URL encurtada' })
  @ApiCreatedResponse({ type: UrlResponseDto })
  @ApiBadRequestResponse({ description: 'URL inválida ou corpo fora do contrato.' })
  @ApiConflictResponse({ description: 'Tentativas de geração de código esgotadas.' })
  create(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    dto: CreateUrlDto,
  ): Promise<UrlResponseDto> {
    return this.urlsService.create(dto);
  }

  @Get(':code')
  @ApiOperation({ summary: 'Consultar URL encurtada' })
  @ApiParam({ name: 'code', example: 'Abc_1234', schema: { type: 'string', pattern: '^[A-Za-z0-9_-]{8}$' } })
  @ApiOkResponse({ type: UrlResponseDto })
  @ApiNotFoundResponse({ description: 'Código inexistente ou inválido.' })
  // A consulta precisa refletir o contador atualizado, sem respostas em cache.
  @Header('Cache-Control', 'no-store')
  findByCode(@Param('code') code: string): Promise<UrlResponseDto> {
    return this.urlsService.findByCode(code);
  }
}
