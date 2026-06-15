/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/require-await */

import { Test, TestingModule } from '@nestjs/testing';
import { AlbumsService } from '../albums.service';
import { PrismaService } from '../../../database/prisma.service';
import { FilesService } from '../../files/files.service';
import { MediaProcessorService } from '../../files/media-processor.service';
import { GenresService } from '../../genres/genres.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('AlbumsService', () => {
  let service: AlbumsService;

  const mockPrisma = {
    album: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    artistProfile: {
      findUnique: jest.fn(),
    },
    track: {
      updateMany: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
    genre: {
      findMany: jest.fn(),
    },
    albumGenre: {
      createMany: jest.fn(),
    },
    trackGenre: {
      createMany: jest.fn(),
    },
    albumCoArtist: {
      createMany: jest.fn(),
    },
    $transaction: jest.fn((cb) => {
      const mockTx = {
        album: { create: mockPrisma.album.create },
        track: {
          create: mockPrisma.track.create,
          update: mockPrisma.track.update,
        },
        genre: { findMany: mockPrisma.genre.findMany },
        albumGenre: { createMany: mockPrisma.albumGenre.createMany },
        trackGenre: { createMany: mockPrisma.trackGenre.createMany },
        albumCoArtist: { createMany: mockPrisma.albumCoArtist.createMany },
      };
      return cb(mockTx);
    }),
  };

  const mockFilesService = {
    saveCover: jest.fn().mockResolvedValue('covers/album.jpg'),
    saveTrack: jest.fn().mockResolvedValue('tracks/track.mp3'),
    deleteFile: jest.fn(),
  };

  const mockMediaProcessor = {
    parseAudioMetadata: jest
      .fn()
      .mockResolvedValue({ duration: 200, title: 'Track' }),
  };

  const mockGenresService = {
    setAlbumGenres: jest.fn(),
    setAlbumCoArtists: jest.fn(),
    setTrackGenres: jest.fn(),
  };

  const mockArtistProfile = {
    id: 'artist-1',
    userId: 'user-1',
    artistName: 'Test Artist',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlbumsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: FilesService, useValue: mockFilesService },
        { provide: MediaProcessorService, useValue: mockMediaProcessor },
        { provide: GenresService, useValue: mockGenresService },
      ],
    }).compile();

    service = module.get<AlbumsService>(AlbumsService);
    jest.clearAllMocks();
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment */

  describe('createAlbum', () => {
    it('должен создать альбом', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);
      mockPrisma.album.create.mockResolvedValue({
        id: 'album-1',
        title: 'New Album',
        artistId: 'artist-1',
      });

      const result = await service.createAlbum('user-1', {
        title: 'New Album',
      });

      expect(result).toHaveProperty('id', 'album-1');
      expect(mockPrisma.album.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: 'New Album',
            artistId: 'artist-1',
          }),
        }),
      );
    });

    it('должен выбросить ошибку если нет профиля артиста', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(null);

      await expect(
        service.createAlbum('user-1', { title: 'New Album' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('findAll', () => {
    it('должен вернуть список альбомов с пагинацией', async () => {
      mockPrisma.album.findMany.mockResolvedValue([
        { id: 'album-1', title: 'Album 1' },
        { id: 'album-2', title: 'Album 2' },
      ]);
      mockPrisma.album.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 20 });

      expect(result.albums).toHaveLength(2);
      expect(result.pagination).toHaveProperty('total', 2);
      expect(result.pagination).toHaveProperty('page', 1);
    });

    it('должен фильтровать по artistId', async () => {
      mockPrisma.album.findMany.mockResolvedValue([]);
      mockPrisma.album.count.mockResolvedValue(0);

      await service.findAll({ artistId: 'artist-1' });

      expect(mockPrisma.album.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { artistId: 'artist-1' },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('должен вернуть альбом с треками', async () => {
      const mockAlbum = {
        id: 'album-1',
        title: 'Album 1',
        tracks: [],
        artist: { artistName: 'Artist' },
      };
      mockPrisma.album.findUnique.mockResolvedValue(mockAlbum);

      const result = await service.findOne('album-1');

      expect(result).toEqual(mockAlbum);
    });

    it('должен выбросить ошибку если альбом не найден', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateAlbum', () => {
    const mockAlbum = {
      id: 'album-1',
      title: 'Old Title',
      artist: { userId: 'user-1' },
    };

    it('должен обновить альбом', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(mockAlbum);
      mockPrisma.album.update.mockResolvedValue({
        ...mockAlbum,
        title: 'New Title',
      });

      const result = await service.updateAlbum('album-1', 'user-1', {
        title: 'New Title',
      });

      expect(result).toHaveProperty('title', 'New Title');
    });

    it('должен выбросить ошибку если альбом не найден', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(null);

      await expect(
        service.updateAlbum('nonexistent', 'user-1', { title: 'New' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец', async () => {
      mockPrisma.album.findUnique.mockResolvedValue({
        ...mockAlbum,
        artist: { userId: 'other-user' },
      });

      await expect(
        service.updateAlbum('album-1', 'user-1', { title: 'New' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('addTracks', () => {
    const mockAlbum = {
      id: 'album-1',
      artistId: 'artist-1',
      artist: { userId: 'user-1' },
    };

    it('должен добавить треки в альбом', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(mockAlbum);
      mockPrisma.track.updateMany.mockResolvedValue({ count: 2 });

      await service.addTracks('album-1', 'user-1', ['track-1', 'track-2']);

      expect(mockPrisma.track.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['track-1', 'track-2'] }, artistId: 'artist-1' },
        data: { albumId: 'album-1' },
      });
    });

    it('должен выбросить ошибку если альбом не найден', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(null);

      await expect(
        service.addTracks('nonexistent', 'user-1', ['track-1']),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец', async () => {
      mockPrisma.album.findUnique.mockResolvedValue({
        ...mockAlbum,
        artist: { userId: 'other-user' },
      });

      await expect(
        service.addTracks('album-1', 'user-1', ['track-1']),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateTracksOrder', () => {
    const mockAlbum = {
      id: 'album-1',
      artist: { userId: 'user-1' },
    };

    it('должен обновить порядок треков', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(mockAlbum);
      mockPrisma.$transaction.mockResolvedValue(undefined);

      await service.updateTracksOrder('album-1', 'user-1', [
        'track-1',
        'track-2',
      ]);

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('должен выбросить ошибку если альбом не найден', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(null);

      await expect(
        service.updateTracksOrder('nonexistent', 'user-1', ['track-1']),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец', async () => {
      mockPrisma.album.findUnique.mockResolvedValue({
        ...mockAlbum,
        artist: { userId: 'other-user' },
      });

      await expect(
        service.updateTracksOrder('album-1', 'user-1', ['track-1']),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('deleteAlbum', () => {
    const mockAlbum = {
      id: 'album-1',
      artist: { userId: 'user-1' },
    };

    it('должен удалить альбом (владелец)', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(mockAlbum);
      mockPrisma.track.updateMany.mockResolvedValue({ count: 0 });

      await service.deleteAlbum('album-1', 'user-1', false);

      expect(mockPrisma.track.updateMany).toHaveBeenCalledWith({
        where: { albumId: 'album-1' },
        data: { albumId: null },
      });
      expect(mockPrisma.album.delete).toHaveBeenCalledWith({
        where: { id: 'album-1' },
      });
    });

    it('должен удалить альбом (админ)', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(mockAlbum);
      mockPrisma.track.updateMany.mockResolvedValue({ count: 0 });

      await service.deleteAlbum('album-1', 'other-user', true);

      expect(mockPrisma.album.delete).toHaveBeenCalled();
    });

    it('должен выбросить ошибку если альбом не найден', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(null);

      await expect(
        service.deleteAlbum('nonexistent', 'user-1', true),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец и не админ', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(mockAlbum);

      await expect(
        service.deleteAlbum('album-1', 'other-user', false),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('createAlbumWithTracks', () => {
    const mockCoverFile = { originalname: 'cover.jpg' } as Express.Multer.File;
    const mockTrackFiles = [
      { originalname: 'track1.mp3', size: 5000000 } as Express.Multer.File,
      { originalname: 'track2.mp3', size: 6000000 } as Express.Multer.File,
    ];

    it('должен создать альбом с треками', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);

      // Настраиваем моки для вызовов ВНУТРИ транзакции
      const mockGenres = [{ id: 'g1', name: 'Rock' }];
      let albumGenreCreateManyCalls = 0;
      let trackGenreCreateManyCalls = 0;

      mockPrisma.$transaction.mockImplementation(async (cb) => {
        const mockTx = {
          album: {
            create: jest.fn().mockResolvedValue({
              id: 'album-1',
              title: 'Album',
              artistId: 'artist-1',
              coverPath: 'covers/album.jpg',
            }),
          },
          track: {
            create: jest
              .fn()
              .mockResolvedValueOnce({
                id: 'track-1',
                title: 'Track 1',
                artistId: 'artist-1',
                albumId: 'album-1',
              })
              .mockResolvedValueOnce({
                id: 'track-2',
                title: 'Track 2',
                artistId: 'artist-1',
                albumId: 'album-1',
              }),
            update: jest.fn(),
          },
          genre: {
            findMany: jest.fn().mockResolvedValue(mockGenres),
          },
          albumGenre: {
            createMany: jest.fn().mockImplementation(() => {
              albumGenreCreateManyCalls++;
              return Promise.resolve({ count: 1 });
            }),
          },
          trackGenre: {
            createMany: jest.fn().mockImplementation(() => {
              trackGenreCreateManyCalls++;
              return Promise.resolve({ count: 1 });
            }),
          },
          albumCoArtist: {
            createMany: jest.fn().mockResolvedValue({ count: 0 }),
          },
        };
        return cb(mockTx);
      });

      const result = await service.createAlbumWithTracks(
        'user-1',
        {
          title: 'Album',
          genres: ['Rock'],
          trackTitles: ['Track 1', 'Track 2'],
        },
        mockCoverFile,
        mockTrackFiles,
      );

      expect(mockFilesService.saveCover).toHaveBeenCalledWith(mockCoverFile);
      expect(result).toHaveProperty('album');
      expect(result).toHaveProperty('tracks');
      expect(result.tracks).toHaveLength(2);

      // Проверяем что albumGenre.createMany был вызван
      expect(albumGenreCreateManyCalls).toBe(1);
      // Проверяем что trackGenre.createMany был вызван для каждого трека
      expect(trackGenreCreateManyCalls).toBe(2);
    });

    it('должен выбросить ошибку если нет профиля артиста', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(null);

      await expect(
        service.createAlbumWithTracks('user-1', { title: 'Album' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('должен сохранить жанры треков если указаны', async () => {
      mockPrisma.artistProfile.findUnique.mockResolvedValue(mockArtistProfile);

      const mockGenres = [{ id: 'g1', name: 'Rock' }];
      let trackGenreCreateManyCalls = 0;
      let genreFindManyCalls = 0;

      mockPrisma.$transaction.mockImplementation(async (cb) => {
        const mockTx = {
          album: {
            create: jest.fn().mockResolvedValue({
              id: 'album-1',
              title: 'Album',
            }),
          },
          track: {
            create: jest
              .fn()
              .mockResolvedValueOnce({ id: 'track-1', title: 'Track 1' })
              .mockResolvedValueOnce({ id: 'track-2', title: 'Track 2' }),
            update: jest.fn(),
          },
          genre: {
            findMany: jest.fn().mockImplementation(() => {
              genreFindManyCalls++;
              return Promise.resolve(mockGenres);
            }),
          },
          albumGenre: {
            createMany: jest.fn().mockResolvedValue({ count: 1 }),
          },
          trackGenre: {
            createMany: jest.fn().mockImplementation(() => {
              trackGenreCreateManyCalls++;
              return Promise.resolve({ count: 1 });
            }),
          },
          albumCoArtist: {
            createMany: jest.fn().mockResolvedValue({ count: 0 }),
          },
        };
        return cb(mockTx);
      });

      await service.createAlbumWithTracks(
        'user-1',
        { title: 'Album', genres: ['Rock'] },
        undefined,
        mockTrackFiles,
      );

      // Проверяем что genre.findMany был вызван
      expect(genreFindManyCalls).toBeGreaterThan(0);
      // Проверяем что trackGenre.createMany был вызван для каждого трека
      expect(trackGenreCreateManyCalls).toBe(2);
    });
  });
});
