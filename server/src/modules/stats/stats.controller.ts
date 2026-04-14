import { Controller, Get, Req } from '@nestjs/common';
import { StatsService } from './stats.service';
import type { Request } from 'express';

@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('home')
  async getHomeStats(@Req() req: Request & { user?: { id: string } }) {
    return this.statsService.getHomeStats(req.user?.id);
  }
}
