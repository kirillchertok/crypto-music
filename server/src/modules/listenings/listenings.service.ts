import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ListeningStatus } from '@prisma/client';

const HEARTBEAT_THRESHOLD = 3; // 3 heartbeat = ~30 сек
const HEARTBEAT_TIMEOUT_MS = 2 * 60 * 1000; // 2 минуты без heartbeat = зависшая сессия

@Injectable()
export class ListeningsService {
  private readonly logger = new Logger(ListeningsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Начать прослушивание
   */
  async startListening(userId: string, trackId: string) {
    // Проверяем, что трек существует
    const track = await this.prisma.track.findUnique({
      where: { id: trackId },
      select: { id: true, isActive: true, artistId: true },
    });

    if (!track) {
      throw new NotFoundException('Трек не найден');
    }

    if (!track.isActive) {
      throw new NotFoundException('Трек неактивен');
    }

    // Проверяем дубликаты за 24 часа (исключая текущую сессию)
    // TODO: для продакшена — раскомментировать проверку
    /*
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const existing = await this.prisma.listening.findFirst({
      where: {
        userId,
        trackId,
        status: ListeningStatus.COMPLETED,
        completedAt: {
          gte: twentyFourHoursAgo,
        },
      },
    });

    if (existing) {
      throw new ForbiddenException(
        'Вы уже прослушивали этот трек в последние 24 часа',
      );
    }
    */

    // Очищаем зависшие сессии текущего пользователя
    await this.cleanupStaleSessions(userId);

    // Создаём новую сессию
    const listening = await this.prisma.listening.create({
      data: {
        userId,
        trackId,
        status: ListeningStatus.IN_PROGRESS,
        heartbeats: 0,
        lastHeartbeatAt: new Date(),
      },
    });

    this.logger.log(`Прослушивание начато: ${listening.id}`);

    return { listeningId: listening.id };
  }

  /**
   * Обновить heartbeat
   */
  async heartbeat(userId: string, listeningId: string) {
    const listening = await this.prisma.listening.findUnique({
      where: { id: listeningId },
      include: { track: true },
    });

    if (!listening) {
      throw new NotFoundException('Сессия прослушивания не найдена');
    }

    if (listening.userId !== userId) {
      throw new ForbiddenException('Доступ запрещён');
    }

    if (listening.status !== ListeningStatus.IN_PROGRESS) {
      throw new ForbiddenException('Прослушивание уже завершено');
    }

    // Очищаем зависшие сессии
    await this.cleanupStaleSessions(userId);

    // Обновляем heartbeat
    const newHeartbeats = listening.heartbeats + 1;

    const updated = await this.prisma.listening.update({
      where: { id: listeningId },
      data: {
        lastHeartbeatAt: new Date(),
        heartbeats: newHeartbeats,
      },
    });

    // Если достигли порога — засчитываем прослушивание
    if (newHeartbeats === HEARTBEAT_THRESHOLD) {
      await this.completeListening(listening);
    }

    return {
      listeningId: updated.id,
      heartbeats: updated.heartbeats,
      status: updated.status,
      isCompleted: newHeartbeats >= HEARTBEAT_THRESHOLD,
    };
  }

  /**
   * Завершить прослушивание (пользователь остановил/переключил)
   */
  async endListening(userId: string, listeningId: string) {
    const listening = await this.prisma.listening.findUnique({
      where: { id: listeningId },
    });

    if (!listening) {
      throw new NotFoundException('Сессия прослушивания не найдена');
    }

    if (listening.userId !== userId) {
      throw new ForbiddenException('Доступ запрещён');
    }

    if (listening.status === ListeningStatus.COMPLETED) {
      return { message: 'Прослушивание уже засчитано' };
    }

    // Помечаем как ABANDONED
    await this.prisma.listening.update({
      where: { id: listeningId },
      data: {
        status: ListeningStatus.ABANDONED,
      },
    });

    this.logger.log(`Прослушивание заброшено: ${listeningId}`);

    return { message: 'Прослушивание остановлено' };
  }

  /**
   * Засчитать прослушивание
   */
  private async completeListening(listening: {
    userId: string;
    trackId: string;
    id: string;
  }) {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Проверяем, нет ли уже засчитанного прослушивания этого трека за 24 часа
    // ИСКЛЮЧАЯ текущую сессию
    const duplicate = await this.prisma.listening.findFirst({
      where: {
        userId: listening.userId,
        trackId: listening.trackId,
        status: ListeningStatus.COMPLETED,
        completedAt: {
          gte: twentyFourHoursAgo,
        },
        id: {
          not: listening.id,
        },
      },
    });

    if (duplicate) {
      this.logger.log(
        `Дубликат прослушивания: ${listening.id} (уже есть засчитанное за 24 часа)`,
      );
      return;
    }

    // Засчитываем
    await this.prisma.listening.update({
      where: { id: listening.id },
      data: {
        status: ListeningStatus.COMPLETED,
        completedAt: new Date(),
      },
    });

    // Инкрементируем playsCount трека
    await this.prisma.track.update({
      where: { id: listening.trackId },
      data: {
        playsCount: {
          increment: 1,
        },
      },
    });

    // Находим артиста и обновляем баланс
    const track = await this.prisma.track.findUnique({
      where: { id: listening.trackId },
      select: { artistId: true },
    });

    if (track) {
      await this.prisma.artistBalance.upsert({
        where: { artistId: track.artistId },
        create: {
          artistId: track.artistId,
          totalEarned: 1,
          availableBalance: 1,
        },
        update: {
          totalEarned: { increment: 1 },
          availableBalance: { increment: 1 },
        },
      });

      this.logger.log(`Баланс артиста ${track.artistId} обновлён (+1 токен)`);
    }

    this.logger.log(`Прослушивание засчитано: ${listening.id}`);
  }

  /**
   * Очистить зависшие сессии (lastHeartbeatAt > 2 мин и status = IN_PROGRESS)
   */
  private async cleanupStaleSessions(userId: string) {
    const cutoffDate = new Date(Date.now() - HEARTBEAT_TIMEOUT_MS);

    const staleSessions = await this.prisma.listening.findMany({
      where: {
        userId,
        status: ListeningStatus.IN_PROGRESS,
        lastHeartbeatAt: {
          lt: cutoffDate,
        },
      },
      select: { id: true },
    });

    if (staleSessions.length > 0) {
      await this.prisma.listening.updateMany({
        where: {
          id: {
            in: staleSessions.map((s) => s.id),
          },
        },
        data: {
          status: ListeningStatus.ABANDONED,
        },
      });

      this.logger.log(`Очищено ${staleSessions.length} зависших сессий`);
    }
  }
}
