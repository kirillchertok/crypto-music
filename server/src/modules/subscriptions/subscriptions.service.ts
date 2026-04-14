import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { SubscriptionStatus } from '@prisma/client';

export interface SubscriptionCheckResult {
  subscription: {
    status: string;
    needsRenewal: boolean;
    daysLeft?: number;
  } | null;
}

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Проверить подписку при входе пользователя
   * - Если истекла → обновить статус на EXPIRED, вернуть { needsRenewal: true }
   * - Если осталось 1-3 дня → вернуть { needsRenewal: false, daysLeft }
   * - Если активна и > 3 дней → вернуть { needsRenewal: false }
   */
  async checkAndNotify(userId: string): Promise<SubscriptionCheckResult> {
    const subscription = await this.prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription) {
      return { subscription: null };
    }

    const now = new Date();
    const end = subscription.currentPeriodEnd;
    const diffMs = end.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));

    // Если подписка истекла
    if (daysLeft <= 0) {
      if (subscription.status !== SubscriptionStatus.EXPIRED) {
        await this.prisma.subscription.update({
          where: { userId },
          data: { status: SubscriptionStatus.EXPIRED },
        });

        this.logger.log(`Подписка пользователя ${userId} истекла`);
      }

      return {
        subscription: {
          status: SubscriptionStatus.EXPIRED,
          needsRenewal: true,
        },
      };
    }

    // Если осталось 1-3 дня
    if (daysLeft <= 3) {
      return {
        subscription: {
          status: subscription.status,
          needsRenewal: false,
          daysLeft,
        },
      };
    }

    // Подписка активна
    return {
      subscription: {
        status: subscription.status,
        needsRenewal: false,
      },
    };
  }

  /**
   * Получить подписку пользователя
   */
  async getSubscription(userId: string) {
    return this.prisma.subscription.findUnique({
      where: { userId },
    });
  }
}
