import { randomBytes } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateUrlDto } from './dto/create-url.dto';
import { UrlResponseDto } from './dto/url-response.dto';
import { Url } from './entities/url.entity';

@Injectable()
export class UrlsService {
  constructor(
    @InjectRepository(Url) private readonly urls: Repository<Url>,
    private readonly config: ConfigService,
  ) {}

  async create(dto: CreateUrlDto): Promise<UrlResponseDto> {
    const url = this.urls.create({
      originalUrl: dto.originalUrl,
      shortCode: this.generateCode(),
      clicks: 0,
    });

    try {
      return this.toResponse(await this.urls.save(url));
    } catch (error) {
      // A restrição UNIQUE protege o banco mesmo sob requisições simultâneas.
      if (error instanceof QueryFailedError &&
        'code' in error.driverError && error.driverError.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Colisão de código. Tente novamente.');
      }
      throw error;
    }
  }

  async findByCode(code: string): Promise<UrlResponseDto> {
    // Evita consultas com formatos que não são gerados pela aplicação.
    if (!/^[A-Za-z0-9_-]{8}$/.test(code)) {
      throw new NotFoundException('URL não encontrada.');
    }
    const url = await this.urls.findOneBy({ shortCode: code });
    if (!url) {
      throw new NotFoundException('URL não encontrada.');
    }
    return this.toResponse(url);
  }

  private generateCode(): string {
    // Seis bytes aleatórios produzem oito caracteres seguros para URLs.
    return randomBytes(6).toString('base64url');
  }

  private toResponse(url: Url): UrlResponseDto {
    const port = this.config.getOrThrow<number>('PORT');
    return {
      shortCode: url.shortCode,
      originalUrl: url.originalUrl,
      shortUrl: `http://127.0.0.1:${port}/r/${url.shortCode}`,
      clicks: url.clicks,
      createdAt: url.createdAt,
    };
  }
}
