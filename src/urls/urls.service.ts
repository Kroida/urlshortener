import { randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateUrlDto } from './dto/create-url.dto';
import { UrlResponseDto } from './dto/url-response.dto';
import { Url } from './entities/url.entity';

const MAX_CODE_ATTEMPTS = 5;

@Injectable()
export class UrlsService {
  constructor(
    @InjectRepository(Url) private readonly urls: Repository<Url>,
    private readonly config: ConfigService,
  ) {}

  async create(dto: CreateUrlDto): Promise<UrlResponseDto> {
    this.parseDestination(dto.originalUrl);

    // O índice UNIQUE é a garantia final contra colisões simultâneas.
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
      const url = this.urls.create({
        originalUrl: dto.originalUrl,
        shortCode: this.generateCode(),
        clicks: 0,
      });

      try {
        return this.toResponse(await this.urls.save(url));
      } catch (error) {
        if (!this.isDuplicateEntry(error)) {
          throw error;
        }
      }
    }

    throw new ConflictException('Não foi possível gerar um código único. Tente novamente.');
  }

  async findByCode(code: string): Promise<UrlResponseDto> {
    return this.toResponse(await this.findEntity(code));
  }

  async resolveRedirect(code: string, countClick = true): Promise<string> {
    const url = await this.findEntity(code);
    const destination = this.parseDestination(url.originalUrl);

    // O incremento é atômico no banco, evitando perda de acessos simultâneos.
    if (countClick) {
      const result = await this.urls.increment({ id: url.id }, 'clicks', 1);
      if (result.affected === 0) {
        throw new NotFoundException('URL não encontrada.');
      }
    }

    return destination.href;
  }

  private async findEntity(code: string): Promise<Url> {
    // Evita consultas com formatos que não são gerados pela aplicação.
    if (!/^[A-Za-z0-9_-]{8}$/.test(code)) {
      throw new NotFoundException('URL não encontrada.');
    }

    const url = await this.urls.findOneBy({ shortCode: code });
    if (!url) {
      throw new NotFoundException('URL não encontrada.');
    }
    return url;
  }

  private parseDestination(value: string): URL {
    // Aceita apenas destinos HTTP(S) absolutos, sem credenciais ou caracteres de controle.
    if (typeof value !== 'string' || value.length > 2048 || !/^https?:\/\/[^/]/i.test(value) || /[\s\u0000-\u001f\u007f\\]/u.test(value)) {
      throw new BadRequestException('Informe uma URL HTTP ou HTTPS válida.');
    }

    let destination: URL;
    try {
      destination = new URL(value);
    } catch {
      throw new BadRequestException('Informe uma URL HTTP ou HTTPS válida.');
    }

    if (!['http:', 'https:'].includes(destination.protocol) || !destination.hostname ||
        destination.username || destination.password) {
      throw new BadRequestException('Informe uma URL HTTP ou HTTPS válida, sem credenciais.');
    }
    return destination;
  }

  private isDuplicateEntry(error: unknown): boolean {
    return error instanceof QueryFailedError &&
      'code' in error.driverError && error.driverError.code === 'ER_DUP_ENTRY';
  }

  private generateCode(): string {
    // Seis bytes aleatórios produzem oito caracteres seguros para URLs.
    return randomBytes(6).toString('base64url');
  }

  private toResponse(url: Url): UrlResponseDto {
    // A origem pública vem do ambiente, sem depender da porta interna.
    const baseUrl = new URL(this.config.getOrThrow<string>('BASE_URL')).origin;
    return {
      shortCode: url.shortCode,
      originalUrl: url.originalUrl,
      shortUrl: `${baseUrl}/${url.shortCode}`,
      clicks: url.clicks,
      createdAt: url.createdAt,
    };
  }
}
