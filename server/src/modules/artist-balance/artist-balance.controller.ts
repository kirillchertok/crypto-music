import {
  Controller,
  Get,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ArtistBalanceService } from './artist-balance.service';

@Controller('artist-balance')
@UseGuards(JwtAuthGuard)
export class ArtistBalanceController {
  constructor(private readonly artistBalanceService: ArtistBalanceService) {}

  /**
   * Получить баланс текущего артиста
   */
  @Get('my')
  async getMyBalance(@CurrentUser() user: User) {
    return this.artistBalanceService.getMyBalance(user.id);
  }

  /**
   * Получить статистику прослушиваний (график по дням)
   */
  @Get('my/stats')
  async getStats(
    @CurrentUser() user: User,
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days?: number,
  ) {
    return this.artistBalanceService.getListeningStats(user.id, days);
  }

  /**
   * Получить топ треков
   */
  @Get('my/top-tracks')
  async getTopTracks(
    @CurrentUser() user: User,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
  ) {
    return this.artistBalanceService.getTopTracks(user.id, limit);
  }

  /**
   * Получить количество уникальных слушателей
   */
  @Get('my/unique-listeners')
  async getUniqueListeners(@CurrentUser() user: User) {
    return this.artistBalanceService.getUniqueListeners(user.id);
  }
}

@Controller('admin/artist-balances')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminArtistBalanceController {
  constructor(private readonly artistBalanceService: ArtistBalanceService) {}

  /**
   * Получить список всех балансов артистов с фильтрацией
   */
  @Get()
  async getAllBalances(
    @Query('minBalance', new DefaultValuePipe(0), ParseIntPipe)
    minBalance?: number,
  ) {
    return this.artistBalanceService.getAllBalances({
      minBalance: minBalance ?? undefined,
    });
  }
}
