import { IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateUrlDto {
  @IsString()
  @MaxLength(2048)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true, require_valid_protocol: true, require_tld: false, disallow_auth: true })
  originalUrl!: string;
}
