import { Test, TestingModule } from '@nestjs/testing';
import { AdminService } from '../admin.service';
import { PrismaService } from '../../../database/prisma.service';
import { FilesService } from '../../files/files.service';
import { NotFoundException } from '@nestjs/common';
import { EmailService } from '../../../common/services/email.service';

describe('AdminService', () => {
  let service: AdminService;

  const mockPrisma = {
    user: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    track: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
    playlist: {
      count: jest.fn(),
    },
    listening: {
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    auditLog: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    $queryRaw: jest.fn(),
  };

  const mockFilesService = {
    deleteFile: jest.fn(),
    cleanupOrphaned: jest.fn().mockResolvedValue({ deleted: 5 }),
  };

  const mockEmailService = {
    sendBanNotification: jest.fn().mockResolvedValue(undefined),
    sendTrackDeletionNotification: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: FilesService, useValue: mockFilesService },
        { provide: EmailService, useValue: mockEmailService },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
    jest.clearAllMocks();
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment */

  describe('getOverviewStats', () => {
    it('должен вернуть общую статистику', async () => {
      mockPrisma.user.count.mockResolvedValue(100);
      mockPrisma.track.count.mockResolvedValue(500);
      mockPrisma.playlist.count.mockResolvedValue(200);
      mockPrisma.listening.count.mockResolvedValue(1000);
      mockPrisma.$queryRaw.mockResolvedValue([]);
      mockPrisma.listening.groupBy.mockResolvedValue([
        { status: 'COMPLETED', _count: { status: 800 } },
        { status: 'ABANDONED', _count: { status: 200 } },
      ]);

      const result = await service.getOverviewStats();

      expect(result).toHaveProperty('totalUsers');
      expect(result).toHaveProperty('totalArtists');
      expect(result).toHaveProperty('totalTracks');
      expect(result).toHaveProperty('totalPlaylists');
      expect(result).toHaveProperty('totalListenings');
      expect(result).toHaveProperty('totalCompletions');
      expect(result).toHaveProperty('listeningStatusDistribution');
    });
  });

  describe('getUsers', () => {
    it('должен вернуть пользователей с пагинацией', async () => {
      mockPrisma.user.findMany.mockResolvedValue([
        {
          id: 'u1',
          email: 'user1@test.ru',
          username: 'user1',
          role: 'USER',
          isBanned: false,
        },
      ]);
      mockPrisma.user.count.mockResolvedValue(1);

      const result = await service.getUsers({ page: 1, limit: 20 });

      expect(result.users).toHaveLength(1);
      expect(result.pagination).toHaveProperty('total', 1);
      expect(result.pagination).toHaveProperty('page', 1);
    });

    it('должен фильтровать по isBanned', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      await service.getUsers({ isBanned: true });

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isBanned: true },
        }),
      );
    });

    it('должен фильтровать по role', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      await service.getUsers({ role: 'ADMIN' });

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { role: 'ADMIN' },
        }),
      );
    });
  });

  describe('getArtists', () => {
    it('должен вернуть артистов с пагинацией', async () => {
      mockPrisma.user.findMany.mockResolvedValue([
        {
          id: 'a1',
          username: 'artist1',
          isArtist: true,
          artistProfile: { artistName: 'Artist 1' },
        },
      ]);
      mockPrisma.user.count.mockResolvedValue(1);

      const result = await service.getArtists({ page: 1, limit: 20 });

      expect(result.artists).toHaveLength(1);
      expect(result.pagination).toHaveProperty('total', 1);
    });

    it('должен фильтровать только isArtist = true', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      await service.getArtists({});

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isArtist: true },
        }),
      );
    });

    it('должен фильтровать забаненных артистов', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      await service.getArtists({ isBanned: true });

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isArtist: true, isBanned: true },
        }),
      );
    });
  });

  describe('getTracks', () => {
    it('должен вернуть треки с пагинацией', async () => {
      mockPrisma.track.findMany.mockResolvedValue([
        { id: 't1', title: 'Track 1', playsCount: 100, isActive: true },
      ]);
      mockPrisma.track.count.mockResolvedValue(1);

      const result = await service.getTracks({ page: 1, limit: 20 });

      expect(result.tracks).toHaveLength(1);
      expect(result.pagination).toHaveProperty('total', 1);
    });

    it('должен фильтровать по isActive', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.track.count.mockResolvedValue(0);

      await service.getTracks({ isActive: false });

      expect(mockPrisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isActive: false },
        }),
      );
    });

    it('должен фильтровать по artistId', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.track.count.mockResolvedValue(0);

      await service.getTracks({ artistId: 'artist-1' });

      expect(mockPrisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { artistId: 'artist-1' },
        }),
      );
    });
  });

  describe('getLogs', () => {
    it('должен вернуть логи аудита с пагинацией', async () => {
      mockPrisma.auditLog.findMany.mockResolvedValue([
        { id: 'log-1', entity: 'TRACK', action: 'CREATE', userId: 'user-1' },
      ]);
      mockPrisma.auditLog.count.mockResolvedValue(1);

      const result = await service.getLogs({ page: 1, limit: 50 });

      expect(result.logs).toHaveLength(1);
      expect(result.pagination).toHaveProperty('total', 1);
    });

    it('должен фильтровать по entity', async () => {
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      await service.getLogs({ entity: 'TRACK' });

      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { entity: 'TRACK' },
        }),
      );
    });

    it('должен фильтровать по action', async () => {
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      await service.getLogs({ action: 'DELETE' });

      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { action: 'DELETE' },
        }),
      );
    });

    it('должен фильтровать по userId', async () => {
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      await service.getLogs({ userId: 'user-1' });

      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-1' },
        }),
      );
    });

    it('должен фильтровать по dateFrom и dateTo', async () => {
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      await service.getLogs({ dateFrom: '2024-01-01', dateTo: '2024-12-31' });

      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            createdAt: {
              gte: new Date('2024-01-01'),
              lte: new Date('2024-12-31'),
            },
          },
        }),
      );
    });
  });

  describe('banUser', () => {
    const mockUser = {
      id: 'user-1',
      email: 'user@test.ru',
      username: 'testuser',
      isBanned: false,
    };

    it('должен забанить пользователя', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.user.update.mockResolvedValue({
        ...mockUser,
        isBanned: true,
        banReason: 'Violation',
      });

      const result = await service.banUser('user-1', 'Violation');

      expect(result.user.isBanned).toBe(true);
      expect(result.reason).toBe('Violation');
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {
          isBanned: true,
          banReason: 'Violation',
          tokenVersion: { increment: 1 },
        },
        select: expect.any(Object),
      });
      expect(mockEmailService.sendBanNotification).toHaveBeenCalledWith(
        'user@test.ru',
        'testuser',
        'Violation',
      );
    });

    it('должен забанить пользователя без причины', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.user.update.mockResolvedValue({ ...mockUser, isBanned: true });

      await service.banUser('user-1');

      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'user-1' },
          data: expect.objectContaining({
            banReason: null,
            isBanned: true,
            tokenVersion: { increment: 1 },
          }),
        }),
      );
    });

    it('должен выбросить ошибку если пользователь не найден', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.banUser('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен увеличить tokenVersion при бане', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.user.update.mockResolvedValue({ ...mockUser, isBanned: true });

      await service.banUser('user-1', 'Violation');

      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tokenVersion: { increment: 1 },
          }),
        }),
      );
    });
  });

  describe('unbanUser', () => {
    const mockUser = {
      id: 'user-1',
      email: 'user@test.ru',
      username: 'testuser',
      isBanned: true,
    };

    it('должен разбанить пользователя', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.user.update.mockResolvedValue({
        ...mockUser,
        isBanned: false,
      });

      await service.unbanUser('user-1');

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {
          isBanned: false,
          banReason: null,
        },
      });
    });

    it('должен выбросить ошибку если пользователь не найден', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.unbanUser('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteTrack', () => {
    const mockTrack = {
      id: 'track-1',
      title: 'Track 1',
      filePath: 'tracks/test.mp3',
      coverPath: 'covers/test.jpg',
      artist: {
        user: {
          email: 'artist@test.ru',
          username: 'artist1',
        },
      },
    };

    it('должен удалить трек', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);

      await service.deleteTrack('track-1');

      expect(mockFilesService.deleteFile).toHaveBeenCalledWith(
        'tracks/test.mp3',
      );
      expect(mockFilesService.deleteFile).toHaveBeenCalledWith(
        'covers/test.jpg',
      );
      expect(mockPrisma.track.delete).toHaveBeenCalledWith({
        where: { id: 'track-1' },
      });
      expect(mockEmailService.sendTrackDeletionNotification).toHaveBeenCalledWith(
        'artist@test.ru',
        'artist1',
        'Track 1',
        undefined,
      );
    });

    it('должен выбросить ошибку если трек не найден', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(null);

      await expect(service.deleteTrack('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('cleanupOrphaned', () => {
    it('должен вызвать cleanupOrphaned у FilesService', async () => {
      const result = await service.cleanupOrphaned();

      expect(mockFilesService.cleanupOrphaned).toHaveBeenCalled();
      expect(result).toEqual({ deleted: 5 });
    });
  });
});
