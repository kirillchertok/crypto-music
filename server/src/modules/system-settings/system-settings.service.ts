import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

const SUBSCRIPTION_PRICE_USD = 10;

@Injectable()
export class SystemSettingsService {
  private readonly logger = new Logger(SystemSettingsService.name);
  private readonly SOL_RATE_KEY = 'sol_usd_rate';

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Установить курс SOL/USD
   */
  async setSolRate(rate: number, userId?: string) {
    const setting = await this.prisma.systemSettings.upsert({
      where: { key: this.SOL_RATE_KEY },
      update: {
        value: rate.toString(),
        updatedBy: userId ?? null,
      },
      create: {
        key: this.SOL_RATE_KEY,
        value: rate.toString(),
        updatedBy: userId ?? null,
      },
    });

    this.logger.log(`Курс SOL/USD установлен: ${rate}`);

    return { rate: parseFloat(setting.value) };
  }

  /**
   * Получить текущий курс SOL/USD
   */
  async getSolRate(): Promise<number> {
    const setting = await this.prisma.systemSettings.findUnique({
      where: { key: this.SOL_RATE_KEY },
    });

    if (!setting) {
      // Значение по умолчанию
      return 150;
    }

    return parseFloat(setting.value);
  }

  /**
   * Рассчитать стоимость подписки в SOL
   */
  async getSubscriptionPrice(): Promise<{
    usd: number;
    sol: number;
    rate: number;
  }> {
    const rate = await this.getSolRate();
    const sol = SUBSCRIPTION_PRICE_USD / rate;

    return {
      usd: SUBSCRIPTION_PRICE_USD,
      sol: Math.round(sol * 1e8) / 1e8,
      rate,
    };
  }
}
