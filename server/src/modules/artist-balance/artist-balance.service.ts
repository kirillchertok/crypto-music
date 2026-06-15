import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ArtistBalanceService {
  private readonly logger = new Logger(ArtistBalanceService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Получить баланс текущего артиста
   */
  async getMyBalance(userId: string) {
    const artistProfile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!artistProfile) {
      throw new NotFoundException('Профиль артиста не найден');
    }

    const balance = await this.prisma.artistBalance.findUnique({
      where: { artistId: artistProfile.id },
    });

    return (
      balance ?? {
        artistId: artistProfile.id,
        totalEarned: 0,
        totalPaid: 0,
        availableBalance: 0,
      }
    );
  }

  /**
   * Получить список всех балансов артистов (для админа)
   */
  async getAllBalances(options?: { minBalance?: number }) {
    const where: Record<string, unknown> = {};

    if (options?.minBalance !== undefined) {
      where.availableBalance = {
        gte: options.minBalance,
      };
    }

    const balances = await this.prisma.artistBalance.findMany({
      where,
      include: {
        artist: {
          select: {
            id: true,
            artistName: true,
            isVerified: true,
            user: {
              select: {
                id: true,
                email: true,
                username: true,
              },
            },
          },
        },
      },
      orderBy: {
        availableBalance: 'desc',
      },
    });

    return balances;
  }

  /**
   * Увеличить баланс артиста (вызывается при завершённом прослушивании)
   */
  async incrementBalance(artistId: string, amount: number = 1) {
    const balance = await this.prisma.artistBalance.upsert({
      where: { artistId },
      create: {
        artistId,
        totalEarned: amount,
        availableBalance: amount,
      },
      update: {
        totalEarned: { increment: amount },
        availableBalance: { increment: amount },
      },
    });

    return balance;
  }

  /**
   * Уменьшить баланс при выплате
   */
  async decrementBalance(artistId: string, amount: number) {
    const balance = await this.prisma.artistBalance.findUnique({
      where: { artistId },
    });

    if (!balance) {
      throw new NotFoundException('Баланс артиста не найден');
    }

    if (balance.availableBalance < amount) {
      throw new Error('Недостаточно средств на балансе');
    }

    return this.prisma.artistBalance.update({
      where: { artistId },
      data: {
        totalPaid: { increment: amount },
        availableBalance: { decrement: amount },
      },
    });
  }

  /**
   * Получить статистику прослушиваний по дням (для графика)
   */
  async getListeningStats(userId: string, days: number = 30) {
    const artistProfile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!artistProfile) {
      throw new NotFoundException('Профиль артиста не найден');
    }

    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const listenings = await this.prisma.listening.groupBy({
      by: ['completedAt'],
      where: {
        track: {
          artistId: artistProfile.id,
        },
        status: 'COMPLETED',
        completedAt: {
          gte: startDate,
        },
      },
      _count: {
        id: true,
      },
    });

    // Группируем по дням
    const dailyStats: Record<string, number> = {};
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = date.toISOString().split('T')[0];
      dailyStats[key] = 0;
    }

    for (const listening of listenings) {
      if (listening.completedAt) {
        const key = listening.completedAt.toISOString().split('T')[0];
        if (dailyStats[key] !== undefined) {
          dailyStats[key] += listening._count.id;
        }
      }
    }

    return Object.entries(dailyStats)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Получить топ треков по playsCount
   */
  async getTopTracks(userId: string, limit: number = 10) {
    const artistProfile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!artistProfile) {
      throw new NotFoundException('Профиль артиста не найден');
    }

    return this.prisma.track
      .findMany({
        where: {
          artistId: artistProfile.id,
        },
        orderBy: {
          playsCount: 'desc',
        },
        take: limit,
        select: {
          id: true,
          title: true,
          playsCount: true,
          duration: true,
          coverPath: true,
          filePath: true,
          createdAt: true,
        },
      })
      .then((tracks) =>
        tracks.map((t) => ({
          ...t,
          coverPath: t.coverPath?.replace(/\\/g, '/') ?? null,
          filePath: t.filePath?.replace(/\\/g, '/') ?? null,
        })),
      );
  }

  /**
   * Получить количество уникальных слушателей
   */
  async getUniqueListeners(userId: string) {
    const artistProfile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!artistProfile) {
      throw new NotFoundException('Профиль артиста не найден');
    }

    const uniqueUsers = await this.prisma.listening.findMany({
      where: {
        track: {
          artistId: artistProfile.id,
        },
        status: 'COMPLETED',
      },
      select: {
        userId: true,
      },
      distinct: ['userId'],
    });

    return {
      total: uniqueUsers.length,
    };
  }
}
