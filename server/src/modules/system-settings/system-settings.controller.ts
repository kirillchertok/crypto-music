import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SystemSettingsService } from './system-settings.service';
import { SetSolRateDto } from './dto/system-settings.dto';

@Controller('admin/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminSettingsController {
  constructor(private readonly systemSettingsService: SystemSettingsService) {}

  /**
   * Установить курс SOL/USD
   */
  @Post('sol-rate')
  @HttpCode(HttpStatus.OK)
  async setSolRate(@Body() dto: SetSolRateDto, @CurrentUser() user: User) {
    return this.systemSettingsService.setSolRate(dto.rate, user.id);
  }
}

@Controller('subscriptions')
export class SubscriptionsPublicController {
  constructor(private readonly systemSettingsService: SystemSettingsService) {}

  /**
   * Получить стоимость подписки в SOL
   */
  @Get('price')
  async getSubscriptionPrice() {
    return this.systemSettingsService.getSubscriptionPrice();
  }
}
