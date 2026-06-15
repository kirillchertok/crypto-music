import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { FilesService } from '../files/files.service';
import { EmailService } from '../../common/services/email.service';
import { SolanaVerificationService } from '../../common/services/solana-verification.service';
import type {
  AdminUsersQueryDto,
  AdminTracksQueryDto,
  AdminLogsQueryDto,
} from './dto/admin-query.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly filesService: FilesService,
    private readonly emailService: EmailService,
    private readonly solanaVerificationService: SolanaVerificationService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Получить пользователей с фильтрацией
   */
  /**
   * Получить общую статистику для админ-панели
   */
  async getOverviewStats() {
    const [
      totalUsers,
      totalArtists,
      totalTracks,
      totalPlaylists,
      totalListenings,
      totalCompletions,
      listeningsByDay,
      tracksByGenre,
      topArtistsByPlays,
      listeningStatusDistribution,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { isArtist: true } }),
      this.prisma.track.count(),
      this.prisma.playlist.count(),
      this.prisma.listening.count(),
      this.prisma.listening.count({ where: { status: 'COMPLETED' } }),
      this.prisma.$queryRaw`
        SELECT DATE(l."startedAt")::text as date, COUNT(*)::int as count
        FROM "Listening" l
        WHERE l."startedAt" > NOW() - INTERVAL '30 days'
        GROUP BY DATE(l."startedAt")
        ORDER BY date
      `,
      this.prisma.$queryRaw`
        SELECT g.name as genre, COUNT(*)::int as count
        FROM "Track" t
        LEFT JOIN "TrackGenre" tg ON t.id = tg."trackId"
        LEFT JOIN "Genre" g ON tg."genreId" = g.id
        WHERE g.name IS NOT NULL
        GROUP BY g.name
        ORDER BY count DESC
        LIMIT 10
      `,
      this.prisma.$queryRaw`
        SELECT ap."artistName" as name, SUM(t."playsCount")::int as plays
        FROM "Track" t
        JOIN "ArtistProfile" ap ON t."artistId" = ap.id
        GROUP BY ap."artistName"
        ORDER BY plays DESC
        LIMIT 10
      `,
      this.prisma.listening.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ]);

    return {
      totalUsers,
      totalArtists,
      totalTracks,
      totalPlaylists,
      totalListenings,
      totalCompletions,
      listeningsByDay,
      tracksByGenre,
      topArtistsByPlays,
      listeningStatusDistribution: listeningStatusDistribution.map((d) => ({
        status: d.status,
        count: d._count.status,
      })),
    };
  }

  async getUsers(query: AdminUsersQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (query.isBanned !== undefined) {
      where.isBanned = query.isBanned;
    }

    if (query.role) {
      where.role = query.role;
    }

    if (query.query) {
      where.OR = [
        { email: { contains: query.query, mode: 'insensitive' } },
        { username: { contains: query.query, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          isArtist: true,
          isBanned: true,
          walletAddress: true,
          tokenVersion: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      users,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Получить артистов (пользователи с isArtist = true)
   */
  async getArtists(query: AdminUsersQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { isArtist: true };

    if (query.isBanned !== undefined) {
      where.isBanned = query.isBanned;
    }

    const [artists, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          username: true,
          isArtist: true,
          isBanned: true,
          walletAddress: true,
          createdAt: true,
          artistProfile: {
            select: {
              artistName: true,
              isVerified: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      artists,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Получить треки с фильтрацией
   */
  async getTracks(query: AdminTracksQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }

    if (query.artistId) {
      where.artistId = query.artistId;
    }

    const [tracks, total] = await Promise.all([
      this.prisma.track.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          playsCount: true,
          isActive: true,
          createdAt: true,
          artist: {
            select: {
              artistName: true,
              user: {
                select: {
                  email: true,
                },
              },
            },
          },
          genres: {
            include: {
              genre: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.track.count({ where }),
    ]);

    return {
      tracks,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getAdmins() {
    const admins = await this.prisma.user.findMany({
      where: { role: 'ADMIN' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isArtist: true,
        isBanned: true,
        walletAddress: true,
        createdAt: true,
      },
    });

    return { admins };
  }

  async prepareAdminAddition(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    if (user.role === 'ADMIN') {
      throw new BadRequestException('Пользователь уже является администратором');
    }

    if (!user.walletAddress) {
      throw new BadRequestException('У пользователя должен быть привязан Phantom Wallet');
    }

    const disableOnchain = this.configService.get<boolean>('app.disableOnchain');
    let programId = this.configService.get<string>('app.solanaProgramId');

    if (!programId && !disableOnchain) {
      throw new BadRequestException('Solana-параметры не настроены');
    }

    if (disableOnchain && !programId) programId = 'mock_program';

    return {
      userId: user.id,
      walletAddress: user.walletAddress,
      programId,
    };
  }

  async confirmAdminAddition(
    adminId: string,
    walletAddress: string,
    txSignature: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { walletAddress },
    });

    if (!user) {
      throw new NotFoundException('Пользователь с таким кошельком не найден');
    }

    if (user.role === 'ADMIN') {
      throw new BadRequestException('Пользователь уже является администратором');
    }

    const programId = this.configService.get<string>('app.solanaProgramId');
    if (!programId) throw new BadRequestException('Solana-параметры не настроены');

    // Получим кошелёк админа, который выполняет подтверждение, чтобы проверить, что он подписал транзакцию
    const adminUser = await this.prisma.user.findUnique({ where: { id: adminId } });
    if (!adminUser || !adminUser.walletAddress) {
      throw new BadRequestException('Текущий админ должен иметь привязанный кошелёк для подтверждения транзакции');
    }

    // Allow bypassing on test/mock signatures (client may send mock signatures when contract calls are disabled)
    if (!txSignature.startsWith('mock_')) {
      await this.solanaVerificationService.verifyAdminAdditionTransaction(
        txSignature,
        programId,
        walletAddress,
        adminUser.walletAddress,
      );
    } else {
      this.logger.log('Mock txSignature received, skipping on-chain verification');
    }

    const existingAdminWallet = await this.prisma.adminWallet.findUnique({
      where: { walletAddress },
    });

    if (existingAdminWallet) {
      throw new BadRequestException('Кошелёк уже зарегистрирован как админ');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { role: 'ADMIN' },
      });

      await tx.adminWallet.create({
        data: {
          userId: user.id,
          walletAddress,
          addedBy: adminId,
        },
      });
    });

    return {
      message: 'Администратор успешно добавлен',
      walletAddress,
      txSignature,
      userId: user.id,
    };
  }

  /**
   * Получить логи аудита с фильтрацией
   */
  /* eslint-disable @typescript-eslint/no-unsafe-assignment */
  /* eslint-disable @typescript-eslint/no-unsafe-member-access */

  /* eslint-disable @typescript-eslint/no-unsafe-argument */
  async getLogs(query: AdminLogsQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 50;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.entity) {
      where.entity = query.entity as any;
    }

    if (query.action) {
      where.action = query.action as any;
    }

    if (query.userId) {
      where.userId = query.userId;
    }

    const createdAtFilter: any = {};
    if (query.dateFrom) {
      createdAtFilter.gte = new Date(query.dateFrom);
    }
    if (query.dateTo) {
      createdAtFilter.lte = new Date(query.dateTo);
    }
    if (Object.keys(createdAtFilter).length > 0) {
      where.createdAt = createdAtFilter;
    }

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Забанить пользователя (increment tokenVersion + установка isBanned)
   */
  async banUser(userId: string, reason?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        isBanned: true,
        banReason: reason || null,
        tokenVersion: { increment: 1 },
      },
      select: {
        id: true,
        email: true,
        username: true,
        isBanned: true,
      },
    });

    this.logger.log(
      `Пользователь ${userId} заблокирован${reason ? `. Причина: ${reason}` : ''}`,
    );

    if (updated.email) {
      await this.emailService.sendBanNotification(
        updated.email,
        updated.username,
        reason,
      );
    }

    return { user: updated, reason };
  }

  /**
   * Разбанить пользователя
   */
  async unbanUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        isBanned: false,
        banReason: null,
      },
    });
  }

  /**
   * Удалить трек (hard delete — файлы + запись из БД)
   */
  async deleteTrack(trackId: string, reason?: string) {
    const track = await this.prisma.track.findUnique({
      where: { id: trackId },
      select: {
        id: true,
        title: true,
        filePath: true,
        coverPath: true,
        artist: {
          select: {
            user: {
              select: {
                email: true,
                username: true,
              },
            },
          },
        },
      },
    });

    if (!track) {
      throw new NotFoundException('Трек не найден');
    }

    // Удаляем файлы
    await this.filesService.deleteFile(track.filePath);
    if (track.coverPath) {
      await this.filesService.deleteFile(track.coverPath);
    }

    const ownerEmail = track.artist.user.email;
    const ownerUsername = track.artist.user.username;
    const trackTitle = track.title;

    // Удаляем запись из БД
    await this.prisma.track.delete({
      where: { id: trackId },
    });

    this.logger.log(`Трек ${trackId} удалён (hard delete)`);

    if (ownerEmail) {
      await this.emailService.sendTrackDeletionNotification(
        ownerEmail,
        ownerUsername,
        trackTitle,
        reason,
      );
    }
  }

  /**
   * Очистить orphaned файлы
   */
  async cleanupOrphaned() {
    return this.filesService.cleanupOrphaned();
  }
}
