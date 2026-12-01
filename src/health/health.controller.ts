import { ApiTags, ApiOperation, ApiOkResponse, ApiServiceUnavailableResponse } from '@nestjs/swagger';
import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';

@ApiTags('Health')
@Controller('api/health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Verificar conexão com o MySQL' })
  @ApiOkResponse({ schema: { type: 'object', required: ['status', 'database'], properties: { status: { type: 'string', example: 'ok' }, database: { type: 'string', example: 'connected' } } } })
  @ApiServiceUnavailableResponse({ schema: { type: 'object', required: ['status', 'database'], properties: { status: { type: 'string', example: 'error' }, database: { type: 'string', example: 'unavailable' } } } })
  check() {
    return this.healthService.check();
  }
}
