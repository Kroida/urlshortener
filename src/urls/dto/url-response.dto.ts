import { ApiProperty } from '@nestjs/swagger';

export class UrlResponseDto {
  @ApiProperty({ example: 'Abc_1234', minLength: 8, maxLength: 8, pattern: '^[A-Za-z0-9_-]{8}$' })
  shortCode!: string;
  @ApiProperty({ example: 'https://example.com/artigo', format: 'uri' })
  originalUrl!: string;
  @ApiProperty({ example: 'http://localhost/Abc_1234', format: 'uri' })
  shortUrl!: string;
  @ApiProperty({ example: 0, type: 'integer', minimum: 0 })
  clicks!: number;
  @ApiProperty({ type: String, format: 'date-time', example: '2026-11-29T20:00:00.000Z' })
  createdAt!: Date;
}
