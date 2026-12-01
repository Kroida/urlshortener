import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateUrlDto {
  @ApiProperty({ example: 'https://example.com/artigo', format: 'uri', maxLength: 2048, description: 'URL HTTP ou HTTPS absoluta, sem credenciais.' })
  @IsString()
  @MaxLength(2048)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true, require_valid_protocol: true, require_tld: false, disallow_auth: true })
  originalUrl!: string;
}
