import { Controller, Get } from '@nestjs/common';

import { HealthService } from './health.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  check(): { status: string; service: string } {
    return this.healthService.check();
  }

  @Get('ready')
  ready(): Promise<{ status: string }> {
    return this.healthService.ready();
  }
}
