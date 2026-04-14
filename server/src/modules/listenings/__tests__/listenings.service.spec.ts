import { Test, TestingModule } from '@nestjs/testing';
import { ListeningsService } from '../listenings.service';
import { PrismaService } from '../../../database/prisma.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ListeningStatus } from '@prisma/client';

describe('ListeningsService', () => {
  let service: ListeningsService;

  const mockUser = {
    id: 'user-1',
    email: 'test@test.ru',
    username: 'testuser',
    passwordHash: 'hash',
    role: 'USER' as const,
    isArtist: false,
    isBanned: false,
    tokenVersion: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTrack = {
    id: 'track-1',
    artistId: 'artist-1',
    isActive: true,
  };

  const mockPrisma = {
    track: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    listening: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    artistBalance: {
      upsert: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListeningsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<ListeningsService>(ListeningsService);

    jest.clearAllMocks();
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment */

  describe('startListening', () => {
    it('должен создать новую сессию прослушивания', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.listening.findFirst.mockResolvedValue(null);
      mockPrisma.listening.findMany.mockResolvedValue([]);
      mockPrisma.listening.create.mockResolvedValue({
        id: 'listening-1',
        userId: mockUser.id,
        trackId: mockTrack.id,
        status: ListeningStatus.IN_PROGRESS,
        heartbeats: 0,
        lastHeartbeatAt: new Date(),
      });

      const result = await service.startListening(mockUser.id, mockTrack.id);

      expect(result).toEqual({ listeningId: 'listening-1' });
      expect(mockPrisma.listening.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: mockUser.id,
          trackId: mockTrack.id,
          status: ListeningStatus.IN_PROGRESS,
        }),
      });
    });

    it('должен выбросить ошибку если трек не найден', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(null);

      await expect(
        service.startListening(mockUser.id, 'nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если трек неактивен', async () => {
      mockPrisma.track.findUnique.mockResolvedValue({
        ...mockTrack,
        isActive: false,
      });

      await expect(
        service.startListening(mockUser.id, mockTrack.id),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если трек уже прослушивался за 24 часа', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.listening.findFirst.mockResolvedValue({
        id: 'existing',
        status: ListeningStatus.COMPLETED,
      });

      await expect(
        service.startListening(mockUser.id, mockTrack.id),
      ).rejects.toThrow(ForbiddenException);
    });

    it('должен разрешить прослушивание если нет дубликатов за 24 часа', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.listening.findFirst.mockResolvedValue(null);
      mockPrisma.listening.findMany.mockResolvedValue([]);
      mockPrisma.listening.create.mockResolvedValue({
        id: 'listening-new',
        userId: mockUser.id,
        trackId: mockTrack.id,
        status: ListeningStatus.IN_PROGRESS,
      });

      const result = await service.startListening(mockUser.id, mockTrack.id);

      expect(result.listeningId).toBe('listening-new');
    });

    it('должен очистить зависшие сессии перед созданием новой', async () => {
      const staleSession = { id: 'stale-1' };
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.listening.findFirst.mockResolvedValue(null);
      mockPrisma.listening.findMany.mockResolvedValue([staleSession]);
      mockPrisma.listening.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.listening.create.mockResolvedValue({
        id: 'listening-after-cleanup',
        userId: mockUser.id,
        trackId: mockTrack.id,
        status: ListeningStatus.IN_PROGRESS,
      });

      await service.startListening(mockUser.id, mockTrack.id);

      expect(mockPrisma.listening.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['stale-1'] } },
        data: { status: ListeningStatus.ABANDONED },
      });
    });
  });

  describe('heartbeat', () => {
    const mockListening = {
      id: 'listening-1',
      userId: mockUser.id,
      trackId: mockTrack.id,
      status: ListeningStatus.IN_PROGRESS,
      heartbeats: 2,
      lastHeartbeatAt: new Date(),
      track: mockTrack,
    };

    it('должен обновить heartbeat и засчитать при 3-м heartbeat', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue({
        ...mockListening,
        heartbeats: 2,
      });
      mockPrisma.listening.findMany.mockResolvedValue([]);
      mockPrisma.listening.update.mockResolvedValue({
        ...mockListening,
        heartbeats: 3,
      });
      mockPrisma.listening.findFirst.mockResolvedValue(null);
      mockPrisma.track.update.mockResolvedValue(mockTrack);
      mockPrisma.track.findUnique.mockResolvedValue({ artistId: 'artist-1' });
      mockPrisma.artistBalance.upsert.mockResolvedValue({});

      const result = await service.heartbeat(mockUser.id, 'listening-1');

      expect(result.isCompleted).toBe(true);
      expect(mockPrisma.artistBalance.upsert).toHaveBeenCalled();
    });

    it('должен выбросить ошибку если сессия не найдена', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue(null);

      await expect(
        service.heartbeat(mockUser.id, 'nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если доступ не от владельца сессии', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue({
        ...mockListening,
        userId: 'other-user',
      });

      await expect(
        service.heartbeat(mockUser.id, 'listening-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('должен выбросить ошибку если сессия уже завершена', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue({
        ...mockListening,
        status: ListeningStatus.COMPLETED,
      });

      await expect(
        service.heartbeat(mockUser.id, 'listening-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('должен обновить heartbeat без завершения если порог не достигнут', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue({
        ...mockListening,
        heartbeats: 1,
      });
      mockPrisma.listening.update.mockResolvedValue({
        ...mockListening,
        heartbeats: 2,
      });
      mockPrisma.listening.findMany.mockResolvedValue([]);

      const result = await service.heartbeat(mockUser.id, 'listening-1');

      expect(result.isCompleted).toBe(false);
      expect(result.heartbeats).toBe(2);
      expect(mockPrisma.track.update).not.toHaveBeenCalled();
    });

    it('должен засчитать прослушивание только один раз при дубликате за 24 часа', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue({
        ...mockListening,
        heartbeats: 2,
      });
      mockPrisma.listening.findMany.mockResolvedValue([]);
      mockPrisma.listening.update.mockResolvedValue({
        ...mockListening,
        heartbeats: 3,
      });
      // Дубликат уже существует
      mockPrisma.listening.findFirst.mockResolvedValue({ id: 'duplicate' });

      const result = await service.heartbeat(mockUser.id, 'listening-1');

      expect(result.isCompleted).toBe(true);
      // playCount не должен быть увеличен при дубликате
      expect(mockPrisma.track.update).not.toHaveBeenCalled();
    });

    it('должен очистить зависшие сессии при heartbeat', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue({
        ...mockListening,
        heartbeats: 1,
      });
      mockPrisma.listening.findMany.mockResolvedValue([{ id: 'stale-2' }]);
      mockPrisma.listening.update.mockResolvedValue({
        ...mockListening,
        heartbeats: 2,
      });
      mockPrisma.listening.updateMany.mockResolvedValue({ count: 1 });

      await service.heartbeat(mockUser.id, 'listening-1');

      expect(mockPrisma.listening.updateMany).toHaveBeenCalled();
    });
  });

  describe('endListening', () => {
    const mockListening = {
      id: 'listening-1',
      userId: mockUser.id,
      status: ListeningStatus.IN_PROGRESS,
    };

    it('должен пометить сессию как ABANDONED если не COMPLETED', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue(mockListening);
      mockPrisma.listening.update.mockResolvedValue({
        ...mockListening,
        status: ListeningStatus.ABANDONED,
      });

      const result = await service.endListening(mockUser.id, 'listening-1');

      expect(result.message).toContain('остановлено');
      expect(mockPrisma.listening.update).toHaveBeenCalledWith({
        where: { id: 'listening-1' },
        data: { status: ListeningStatus.ABANDONED },
      });
    });

    it('должен вернуть успех если прослушивание уже засчитано', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue({
        ...mockListening,
        status: ListeningStatus.COMPLETED,
      });

      const result = await service.endListening(mockUser.id, 'listening-1');

      expect(result.message).toContain('уже засчитано');
      expect(mockPrisma.listening.update).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку если сессия не найдена', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue(null);

      await expect(
        service.endListening(mockUser.id, 'nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец сессии', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue({
        ...mockListening,
        userId: 'other-user',
      });

      await expect(
        service.endListening(mockUser.id, 'listening-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('cleanupStaleSessions', () => {
    it('должен пометить зависшие сессии как ABANDONED', async () => {
      mockPrisma.listening.findMany.mockResolvedValue([
        { id: 'stale-1' },
        { id: 'stale-2' },
      ]);
      mockPrisma.listening.updateMany.mockResolvedValue({ count: 2 });

      // Вызываем через startListening который вызывает cleanupStaleSessions
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.listening.findFirst.mockResolvedValue(null);
      mockPrisma.listening.create.mockResolvedValue({ id: 'new-listening' });

      await service.startListening(mockUser.id, mockTrack.id);

      expect(mockPrisma.listening.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['stale-1', 'stale-2'] } },
        data: { status: ListeningStatus.ABANDONED },
      });
    });

    it('не должен обновлять если нет зависших сессий', async () => {
      mockPrisma.listening.findMany.mockResolvedValue([]);
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.listening.findFirst.mockResolvedValue(null);
      mockPrisma.listening.create.mockResolvedValue({ id: 'new-listening' });

      await service.startListening(mockUser.id, mockTrack.id);

      expect(mockPrisma.listening.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('completeListening (через heartbeat)', () => {
    const mockListeningForComplete = {
      id: 'listening-1',
      userId: mockUser.id,
      trackId: mockTrack.id,
      status: ListeningStatus.IN_PROGRESS,
      heartbeats: 2,
      lastHeartbeatAt: new Date(),
      track: mockTrack,
    };

    it('должен увеличить playsCount трека при завершении', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue(
        mockListeningForComplete,
      );
      mockPrisma.listening.findMany.mockResolvedValue([]);
      mockPrisma.listening.update.mockResolvedValue({
        ...mockListeningForComplete,
        heartbeats: 3,
      });
      mockPrisma.listening.findFirst.mockResolvedValue(null);
      mockPrisma.track.update.mockResolvedValue(mockTrack);
      mockPrisma.track.findUnique.mockResolvedValue({ artistId: 'artist-1' });
      mockPrisma.artistBalance.upsert.mockResolvedValue({});

      await service.heartbeat(mockUser.id, 'listening-1');

      expect(mockPrisma.track.update).toHaveBeenCalledWith({
        where: { id: mockTrack.id },
        data: { playsCount: { increment: 1 } },
      });
    });

    it('должен создать запись баланса артиста если её нет', async () => {
      mockPrisma.listening.findUnique.mockResolvedValue(
        mockListeningForComplete,
      );
      mockPrisma.listening.findMany.mockResolvedValue([]);
      mockPrisma.listening.update.mockResolvedValue({
        ...mockListeningForComplete,
        heartbeats: 3,
      });
      mockPrisma.listening.findFirst.mockResolvedValue(null);
      mockPrisma.track.update.mockResolvedValue(mockTrack);
      mockPrisma.track.findUnique.mockResolvedValue({ artistId: 'artist-new' });
      mockPrisma.artistBalance.upsert.mockResolvedValue({});

      await service.heartbeat(mockUser.id, 'listening-1');

      expect(mockPrisma.artistBalance.upsert).toHaveBeenCalledWith({
        where: { artistId: 'artist-new' },
        create: {
          artistId: 'artist-new',
          totalEarned: 1,
          availableBalance: 1,
        },
        update: {
          totalEarned: { increment: 1 },
          availableBalance: { increment: 1 },
        },
      });
    });
  });
});
