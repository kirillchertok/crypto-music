import { Test, TestingModule } from '@nestjs/testing';
import { ArtistBalanceService } from '../artist-balance.service';
import { PrismaService } from '../../../database/prisma.service';
import { NotFoundException } from '@nestjs/common';

/* eslint-disable @typescript-eslint/no-unsafe-assignment */

describe('ArtistBalanceService', () => {
  let service: ArtistBalanceService;

  const mockPrisma = {
    artistProfile: {
      findUnique: jest.fn(),
    },
    artistBalance: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
    },
    listening: {
      groupBy: jest.fn(),
      findMany: jest.fn(),
    },
    track: {
      findMany: jest.fn(),
    },
  };

  const mockArtistProfile = {
    id: 'artist-1',
    userId: 'user-1',
    artistName: 'Test Artist',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ArtistBalanceService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<ArtistBalanceService>(ArtistBalanceService);
    jest.clearAllMocks();
  });

  describe('getMyBalance', () => {
    it('должен вернуть баланс артиста', async () => {
      const mockBalance = {
        artistId: 'artist-1',
        totalEarned: 100,
        totalPaid: 50,
        availableBalance: 50,
      };

      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.artistBalance.findUnique.mockResolvedValue(mockBalance);

      const result = await service.getMyBalance('user-1');

      expect(result).toEqual(mockBalance);
    });

    it('должен выбросить ошибку если профиль артиста не найден', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(null);

      await expect(service.getMyBalance('user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен вернуть нули если баланс ещё не создан', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.artistBalance.findUnique.mockResolvedValue(null);

      const result = await service.getMyBalance('user-1');

      expect(result).toEqual({
        artistId: 'artist-1',
        totalEarned: 0,
        totalPaid: 0,
        availableBalance: 0,
      });
    });
  });

  describe('incrementBalance', () => {
    it('должен создать баланс если его нет', async () => {
      const mockBalance = {
        artistId: 'artist-1',
        totalEarned: 1,
        totalPaid: 0,
        availableBalance: 1,
      };

      mockPrisma.artistBalance.upsert.mockResolvedValue(mockBalance);

      const result = await service.incrementBalance('artist-1', 1);

      expect(result).toEqual(mockBalance);
      expect(mockPrisma.artistBalance.upsert).toHaveBeenCalledWith({
        where: { artistId: 'artist-1' },
        create: {
          artistId: 'artist-1',
          totalEarned: 1,
          availableBalance: 1,
        },
        update: {
          totalEarned: { increment: 1 },
          availableBalance: { increment: 1 },
        },
      });
    });

    it('должен увеличить существующий баланс', async () => {
      const mockBalance = {
        artistId: 'artist-1',
        totalEarned: 101,
        totalPaid: 50,
        availableBalance: 51,
      };

      mockPrisma.artistBalance.upsert.mockResolvedValue(mockBalance);

      const result = await service.incrementBalance('artist-1', 1);

      expect(result.availableBalance).toBe(51);
      expect(result.totalEarned).toBe(101);
    });

    it('должен использовать значение по умолчанию 1 если amount не указан', async () => {
      mockPrisma.artistBalance.upsert.mockResolvedValue({
        artistId: 'artist-1',
        totalEarned: 1,
        availableBalance: 1,
      });

      await service.incrementBalance('artist-1');

      expect(mockPrisma.artistBalance.upsert).toHaveBeenCalledWith({
        where: { artistId: 'artist-1' },
        create: {
          artistId: 'artist-1',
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

  describe('decrementBalance', () => {
    it('должен уменьшить баланс при выплате', async () => {
      const mockBalance = {
        artistId: 'artist-1',
        totalEarned: 200,
        totalPaid: 50,
        availableBalance: 150,
      };

      mockPrisma.artistBalance.findUnique.mockResolvedValue(mockBalance);
      mockPrisma.artistBalance.update.mockResolvedValue({
        ...mockBalance,
        totalPaid: 150,
        availableBalance: 50,
      });

      await service.decrementBalance('artist-1', 100);

      expect(mockPrisma.artistBalance.update).toHaveBeenCalledWith({
        where: { artistId: 'artist-1' },
        data: {
          totalPaid: { increment: 100 },
          availableBalance: { decrement: 100 },
        },
      });
    });

    it('должен выбросить ошибку если баланс не найден', async () => {
      mockPrisma.artistBalance.findUnique.mockResolvedValue(null);

      await expect(service.decrementBalance('artist-1', 100)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен выбросить ошибку если недостаточно средств', async () => {
      mockPrisma.artistBalance.findUnique.mockResolvedValue({
        artistId: 'artist-1',
        availableBalance: 30,
      });

      await expect(service.decrementBalance('artist-1', 100)).rejects.toThrow(
        'Недостаточно средств на балансе',
      );
    });

    it('должен выбросить ошибку если баланс равен нулю', async () => {
      mockPrisma.artistBalance.findUnique.mockResolvedValue({
        artistId: 'artist-1',
        availableBalance: 0,
      });

      await expect(service.decrementBalance('artist-1', 100)).rejects.toThrow(
        'Недостаточно средств на балансе',
      );
    });

    it('должен уменьшить баланс точно на сумму выплаты', async () => {
      const mockBalance = {
        artistId: 'artist-1',
        totalEarned: 100,
        totalPaid: 0,
        availableBalance: 100,
      };

      mockPrisma.artistBalance.findUnique.mockResolvedValue(mockBalance);
      mockPrisma.artistBalance.update.mockResolvedValue({
        ...mockBalance,
        totalPaid: 100,
        availableBalance: 0,
      });

      const result = await service.decrementBalance('artist-1', 100);

      expect(result.availableBalance).toBe(0);
      expect(result.totalPaid).toBe(100);
    });
  });

  describe('getAllBalances', () => {
    it('должен вернуть все балансы', async () => {
      const mockBalances = [
        {
          artistId: 'artist-1',
          availableBalance: 150,
          artist: { artistName: 'Artist 1' },
        },
        {
          artistId: 'artist-2',
          availableBalance: 50,
          artist: { artistName: 'Artist 2' },
        },
      ];

      mockPrisma.artistBalance.findMany.mockResolvedValue(mockBalances);

      const result = await service.getAllBalances();

      expect(result).toHaveLength(2);
      expect(result[0].availableBalance).toBe(150);
    });

    it('должен отфильтровать артистов с балансом >= minBalance', async () => {
      const mockBalances = [
        {
          artistId: 'artist-1',
          availableBalance: 150,
          artist: { artistName: 'Artist 1' },
        },
      ];

      mockPrisma.artistBalance.findMany.mockResolvedValue(mockBalances);

      const result = await service.getAllBalances({ minBalance: 100 });

      expect(result).toHaveLength(1);
      expect(mockPrisma.artistBalance.findMany).toHaveBeenCalledWith({
        where: {
          availableBalance: {
            gte: 100,
          },
        },
        include: expect.any(Object),
        orderBy: {
          availableBalance: 'desc',
        },
      });
    });

    it('должен вернуть пустой массив если нет балансов', async () => {
      mockPrisma.artistBalance.findMany.mockResolvedValue([]);

      const result = await service.getAllBalances();

      expect(result).toEqual([]);
    });
  });

  describe('getListeningStats', () => {
    it('должен вернуть статистику прослушиваний по дням', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.listening.groupBy.mockResolvedValue([
        {
          completedAt: new Date(),
          _count: { id: 5 },
        },
      ]);

      const result = await service.getListeningStats('user-1', 7);

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(7);
      expect(result[0]).toHaveProperty('date');
      expect(result[0]).toHaveProperty('count');
    });

    it('должен выбросить ошибку если профиль артиста не найден', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(null);

      await expect(
        service.getListeningStats('nonexistent-user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен использовать 30 дней по умолчанию', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.listening.groupBy.mockResolvedValue([]);

      await service.getListeningStats('user-1');

      expect(mockPrisma.listening.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            completedAt: expect.objectContaining({
              gte: expect.any(Date),
            }),
          }),
        }),
      );
    });

    it('должен вернуть массив с нулями если нет прослушиваний', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.listening.groupBy.mockResolvedValue([]);

      const result = await service.getListeningStats('user-1', 3);

      expect(result).toHaveLength(3);
      result.forEach((item: { count: number }) => {
        expect(item.count).toBe(0);
      });
    });
  });

  describe('getTopTracks', () => {
    it('должен вернуть топ треков по playsCount', async () => {
      const mockTracks = [
        {
          id: 'track-1',
          title: 'Track 1',
          playsCount: 100,
          duration: 180,
          createdAt: new Date(),
        },
        {
          id: 'track-2',
          title: 'Track 2',
          playsCount: 50,
          duration: 200,
          createdAt: new Date(),
        },
      ];

      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.track.findMany.mockResolvedValue(mockTracks);

      const result = await service.getTopTracks('user-1');

      expect(result).toHaveLength(2);
      expect(result[0].playsCount).toBe(100);
      expect(mockPrisma.track.findMany).toHaveBeenCalledWith({
        where: { artistId: 'artist-1' },
        orderBy: { playsCount: 'desc' },
        take: 10,
        select: expect.any(Object),
      });
    });

    it('должен выбросить ошибку если профиль артиста не найден', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(null);

      await expect(service.getTopTracks('nonexistent-user')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен использовать кастомный limit', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.track.findMany.mockResolvedValue([]);

      await service.getTopTracks('user-1', 5);

      expect(mockPrisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 5,
        }),
      );
    });
  });

  describe('getUniqueListeners', () => {
    it('должен вернуть количество уникальных слушателей', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.listening.findMany.mockResolvedValue([
        { userId: 'user-1' },
        { userId: 'user-2' },
        { userId: 'user-3' },
      ]);

      const result = await service.getUniqueListeners('user-1');

      expect(result.total).toBe(3);
      expect(mockPrisma.listening.findMany).toHaveBeenCalledWith({
        where: {
          track: { artistId: 'artist-1' },
          status: 'COMPLETED',
        },
        select: { userId: true },
        distinct: ['userId'],
      });
    });

    it('должен выбросить ошибку если профиль артиста не найден', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(null);

      await expect(
        service.getUniqueListeners('nonexistent-user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен вернуть 0 если нет слушателей', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.listening.findMany.mockResolvedValue([]);

      const result = await service.getUniqueListeners('user-1');

      expect(result.total).toBe(0);
    });
  });
});
