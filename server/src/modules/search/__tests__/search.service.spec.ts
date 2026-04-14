import { Test, TestingModule } from '@nestjs/testing';
import { SearchService } from '../search.service';
import { PrismaService } from '../../../database/prisma.service';

describe('SearchService', () => {
  let service: SearchService;

  const mockPrisma = {
    track: {
      findMany: jest.fn(),
    },
    artistProfile: {
      findMany: jest.fn(),
    },
    playlist: {
      findMany: jest.fn(),
    },
    album: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SearchService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SearchService>(SearchService);
    jest.clearAllMocks();
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment */

  describe('search', () => {
    it('должен искать по всем типам если type = all', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.artistProfile.findMany.mockResolvedValue([]);
      mockPrisma.playlist.findMany.mockResolvedValue([]);
      mockPrisma.album.findMany.mockResolvedValue([]);

      const result = await service.search('test', 'all', 10);

      expect(result).toHaveProperty('tracks');
      expect(result).toHaveProperty('artists');
      expect(result).toHaveProperty('playlists');
      expect(result).toHaveProperty('albums');
      expect(mockPrisma.track.findMany).toHaveBeenCalled();
      expect(mockPrisma.artistProfile.findMany).toHaveBeenCalled();
      expect(mockPrisma.playlist.findMany).toHaveBeenCalled();
      expect(mockPrisma.album.findMany).toHaveBeenCalled();
    });

    it('должен искать только треки если type = tracks', async () => {
      mockPrisma.track.findMany.mockResolvedValue([
        { id: 't1', title: 'Test Track', artist: { artistName: 'Artist' } },
      ]);

      const result = await service.search('test', 'tracks', 10);

      expect(result).toHaveProperty('tracks');
      expect(result).not.toHaveProperty('artists');
      expect(result).not.toHaveProperty('playlists');
      expect(result).not.toHaveProperty('albums');
      expect(mockPrisma.track.findMany).toHaveBeenCalledWith({
        where: {
          isActive: true,
          title: { contains: 'test', mode: 'insensitive' },
        },
        orderBy: { playsCount: 'desc' },
        take: 10,
        select: expect.any(Object),
      });
    });

    it('должен искать только артистов если type = artists', async () => {
      mockPrisma.artistProfile.findMany.mockResolvedValue([
        { id: 'a1', artistName: 'Test Artist' },
      ]);

      const result = await service.search('test', 'artists', 10);

      expect(result).toHaveProperty('artists');
      expect(result).not.toHaveProperty('tracks');
      expect(mockPrisma.artistProfile.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { artistName: { contains: 'test', mode: 'insensitive' } },
            { bio: { contains: 'test', mode: 'insensitive' } },
          ],
        },
        orderBy: { isVerified: 'desc' },
        take: 10,
        select: expect.any(Object),
      });
    });

    it('должен искать только плейлисты если type = playlists', async () => {
      mockPrisma.playlist.findMany.mockResolvedValue([
        { id: 'p1', title: 'Test Playlist', isPublic: true },
      ]);

      const result = await service.search('test', 'playlists', 10);

      expect(result).toHaveProperty('playlists');
      expect(result).not.toHaveProperty('tracks');
      expect(mockPrisma.playlist.findMany).toHaveBeenCalledWith({
        where: {
          isPublic: true,
          title: { contains: 'test', mode: 'insensitive' },
        },
        include: expect.any(Object),
        take: 10,
      });
    });

    it('должен искать только альбомы если type = albums', async () => {
      mockPrisma.album.findMany.mockResolvedValue([
        {
          id: 'al1',
          title: 'Test Album',
          artist: { id: 'a1', artistName: 'Artist' },
        },
      ]);

      const result = await service.search('test', 'albums', 10);

      expect(result).toHaveProperty('albums');
      expect(result).not.toHaveProperty('tracks');
      expect(mockPrisma.album.findMany).toHaveBeenCalledWith({
        where: {
          title: { contains: 'test', mode: 'insensitive' },
        },
        include: expect.any(Object),
        orderBy: { releaseDate: 'desc' },
        take: 10,
      });
    });

    it('должен использовать type по умолчанию all', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.artistProfile.findMany.mockResolvedValue([]);
      mockPrisma.playlist.findMany.mockResolvedValue([]);
      mockPrisma.album.findMany.mockResolvedValue([]);

      await service.search('test');

      expect(mockPrisma.track.findMany).toHaveBeenCalled();
    });

    it('должен использовать limit по умолчанию 20', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.artistProfile.findMany.mockResolvedValue([]);
      mockPrisma.playlist.findMany.mockResolvedValue([]);
      mockPrisma.album.findMany.mockResolvedValue([]);

      await service.search('test', 'all');

      expect(mockPrisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 20 }),
      );
    });

    it('должен ограничить limit максимум 50', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.artistProfile.findMany.mockResolvedValue([]);
      mockPrisma.playlist.findMany.mockResolvedValue([]);
      mockPrisma.album.findMany.mockResolvedValue([]);

      await service.search('test', 'all', 100);

      expect(mockPrisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 50 }),
      );
    });

    it('должен вернуть пустые массивы если ничего не найдено', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.artistProfile.findMany.mockResolvedValue([]);
      mockPrisma.playlist.findMany.mockResolvedValue([]);
      mockPrisma.album.findMany.mockResolvedValue([]);

      const result = await service.search('nonexistent', 'all');

      expect(result.tracks).toEqual([]);
      expect(result.artists).toEqual([]);
      expect(result.playlists).toEqual([]);
      expect(result.albums).toEqual([]);
    });

    it('должен искать треки только активные', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.artistProfile.findMany.mockResolvedValue([]);
      mockPrisma.playlist.findMany.mockResolvedValue([]);
      mockPrisma.album.findMany.mockResolvedValue([]);

      await service.search('test', 'tracks');

      expect(mockPrisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isActive: true }),
        }),
      );
    });

    it('должен искать плейлисты только публичные', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.artistProfile.findMany.mockResolvedValue([]);
      mockPrisma.playlist.findMany.mockResolvedValue([]);
      mockPrisma.album.findMany.mockResolvedValue([]);

      await service.search('test', 'playlists');

      expect(mockPrisma.playlist.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isPublic: true }),
        }),
      );
    });
  });
});
