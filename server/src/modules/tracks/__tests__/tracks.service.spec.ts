import { Test, TestingModule } from '@nestjs/testing';
import { TracksService } from '../tracks.service';
import { PrismaService } from '../../../database/prisma.service';
import { FilesService } from '../../files/files.service';
import { MediaProcessorService } from '../../files/media-processor.service';
import { GenresService } from '../../genres/genres.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('TracksService', () => {
  let service: TracksService;

  const mockPrisma = {
    track: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    album: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    artistProfile: {
      create: jest.fn(),
    },
    genre: {
      findMany: jest.fn(),
    },
  };

  const mockFilesService = {
    saveTrack: jest.fn().mockResolvedValue('tracks/test.mp3'),
    saveCover: jest.fn().mockResolvedValue('covers/test.jpg'),
    deleteFile: jest.fn(),
  };

  const mockMediaProcessor = {
    parseAudioMetadata: jest
      .fn()
      .mockResolvedValue({ duration: 180, title: 'Test Track' }),
  };

  const mockGenresService = {
    setTrackGenres: jest.fn(),
    setTrackCoArtists: jest.fn(),
    getTrackGenres: jest.fn().mockResolvedValue([]),
    getTrackCoArtists: jest.fn().mockResolvedValue([]),
  };

  const mockUser = {
    id: 'user-1',
    username: 'testuser',
    artistProfile: null,
  };

  const mockArtistProfile = {
    id: 'artist-1',
    userId: 'user-1',
    artistName: 'Test Artist',
    bio: '',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TracksService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: FilesService, useValue: mockFilesService },
        { provide: MediaProcessorService, useValue: mockMediaProcessor },
        { provide: GenresService, useValue: mockGenresService },
      ],
    }).compile();

    service = module.get<TracksService>(TracksService);
    jest.clearAllMocks();
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment */

  describe('createTrack', () => {
    const createTrackDto = {
      title: 'New Track',
      albumId: undefined as string | undefined,
      genres: [] as string[],
      coArtistIds: [] as string[],
    };

    const mockTrackFile = {
      originalname: 'test.mp3',
      size: 5000000,
    } as Express.Multer.File;
    const mockCoverFile = {
      originalname: 'cover.jpg',
      size: 500000,
    } as Express.Multer.File;

    it('должен создать трек с ArtistProfile', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        artistProfile: mockArtistProfile,
      });
      mockPrisma.track.create.mockResolvedValue({
        id: 'track-1',
        title: 'New Track',
        artistId: 'artist-1',
      });

      const result = await service.createTrack(
        'user-1',
        createTrackDto,
        mockTrackFile,
        mockCoverFile,
      );

      expect(result).toHaveProperty('id');
      expect(mockPrisma.track.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: 'New Track',
            artistId: 'artist-1',
          }),
        }),
      );
    });

    it('должен создать ArtistProfile если его нет', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.artistProfile.create.mockResolvedValue(mockArtistProfile);
      mockPrisma.track.create.mockResolvedValue({
        id: 'track-1',
        title: 'New Track',
        artistId: 'artist-1',
      });

      await service.createTrack(
        'user-1',
        createTrackDto,
        mockTrackFile,
        mockCoverFile,
      );

      expect(mockPrisma.artistProfile.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          artistName: 'testuser',
          bio: '',
        },
      });
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { isArtist: true },
      });
    });

    it('должен выбросить ошибку если пользователь не найден', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.createTrack(
          'nonexistent',
          createTrackDto,
          mockTrackFile,
          mockCoverFile,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если альбом не найден', async () => {
      mockPrisma.album.findUnique.mockResolvedValue(null);

      await expect(
        service.createTrack(
          'user-1',
          { ...createTrackDto, albumId: 'nonexistent' },
          mockTrackFile,
          mockCoverFile,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен сохранить жанры и соавторов если указаны', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        artistProfile: mockArtistProfile,
      });
      mockPrisma.track.create.mockResolvedValue({
        id: 'track-1',
        title: 'New Track',
        artistId: 'artist-1',
      });

      // Mock для genre.findMany - возвращает жанры по названиям
      mockPrisma.genre.findMany.mockResolvedValue([
        { id: 'genre-1', name: 'Rock' },
      ]);

      // Mock для getTrackGenres и getTrackCoArtists (вызываются в конце)
      mockGenresService.getTrackGenres.mockResolvedValue([
        { id: 'genre-1', name: 'Rock' },
      ]);
      mockGenresService.getTrackCoArtists.mockResolvedValue([
        { id: 'co-1', artistName: 'Co Artist' },
      ]);

      await service.createTrack(
        'user-1',
        { ...createTrackDto, genres: ['Rock'], coArtistIds: ['co-1'] },
        mockTrackFile,
        mockCoverFile,
      );

      // Проверяем что genre.findMany был вызван
      expect(mockPrisma.genre.findMany).toHaveBeenCalledWith({
        where: {
          name: {
            in: ['Rock'],
          },
        },
      });

      // Проверяем что setTrackGenres был вызван с ID жанров
      expect(mockGenresService.setTrackGenres).toHaveBeenCalledWith('track-1', [
        'genre-1',
      ]);
      expect(mockGenresService.setTrackCoArtists).toHaveBeenCalledWith(
        'track-1',
        ['co-1'],
      );
    });

    it('должен удалить файл при ошибке создания', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        artistProfile: mockArtistProfile,
      });
      mockPrisma.track.create.mockRejectedValue(new Error('DB error'));

      await expect(
        service.createTrack(
          'user-1',
          createTrackDto,
          mockTrackFile,
          mockCoverFile,
        ),
      ).rejects.toThrow('DB error');

      expect(mockFilesService.deleteFile).toHaveBeenCalledWith(
        'tracks/test.mp3',
      );
    });
  });

  describe('update', () => {
    const mockTrack = {
      id: 'track-1',
      title: 'Old Title',
      filePath: 'tracks/old.mp3',
      coverPath: 'covers/old.jpg',
      artist: { userId: 'user-1' },
    };

    it('должен обновить трек', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.track.update.mockResolvedValue({
        ...mockTrack,
        title: 'New Title',
      });

      const result = await service.update('track-1', 'user-1', {
        title: 'New Title',
      });

      expect(result).toHaveProperty('title', 'New Title');
      expect(mockPrisma.track.update).toHaveBeenCalled();
    });

    it('должен выбросить ошибку если трек не найден', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(null);

      await expect(
        service.update('nonexistent', 'user-1', { title: 'New Title' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец', async () => {
      const nonOwnerTrack = {
        id: 'track-1',
        title: 'Old Title',
        filePath: 'tracks/old.mp3',
        coverPath: 'covers/old.jpg',
        artist: { userId: 'other-user' },
      };
      mockPrisma.track.findUnique.mockResolvedValue(nonOwnerTrack);

      await expect(
        service.update('track-1', 'user-1', { title: 'New Title' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('должен заменить аудиофайл если загружен новый', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.track.update.mockResolvedValue(mockTrack);
      const newTrackFile = {
        originalname: 'new.mp3',
        size: 6000000,
      } as Express.Multer.File;

      await service.update('track-1', 'user-1', {}, newTrackFile);

      expect(mockFilesService.deleteFile).toHaveBeenCalledWith(
        'tracks/old.mp3',
      );
      expect(mockMediaProcessor.parseAudioMetadata).toHaveBeenCalled();
    });

    it('должен заменить обложку если загружена новая', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.track.update.mockResolvedValue(mockTrack);
      const newCoverFile = { originalname: 'new.jpg' } as Express.Multer.File;

      await service.update('track-1', 'user-1', {}, undefined, newCoverFile);

      expect(mockFilesService.deleteFile).toHaveBeenCalledWith(
        'covers/old.jpg',
      );
    });

    it('должен обновить соавторов если указаны', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);
      mockPrisma.track.update.mockResolvedValue(mockTrack);

      await service.update('track-1', 'user-1', {
        coArtistIds: ['co-1', 'co-2'],
      });

      expect(mockGenresService.setTrackCoArtists).toHaveBeenCalledWith(
        'track-1',
        ['co-1', 'co-2'],
      );
    });
  });

  describe('findAll', () => {
    it('должен вернуть список треков с пагинацией', async () => {
      mockPrisma.track.findMany.mockResolvedValue([
        { id: 'track-1', title: 'Track 1' },
        { id: 'track-2', title: 'Track 2' },
      ]);
      mockPrisma.track.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 20 });

      expect(result.tracks).toHaveLength(2);
      expect(result.pagination).toHaveProperty('total', 2);
      expect(result.pagination).toHaveProperty('page', 1);
      expect(result.pagination).toHaveProperty('totalPages', 1);
    });

    it('должен фильтровать по жанру', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.track.count.mockResolvedValue(0);

      await service.findAll({ genre: 'rock' });

      expect(mockPrisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            genre: { contains: 'rock', mode: 'insensitive' },
          }),
        }),
      );
    });

    it('должен фильтровать по artistId', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.track.count.mockResolvedValue(0);

      await service.findAll({ artistId: 'artist-1' });

      expect(mockPrisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ artistId: 'artist-1' }),
        }),
      );
    });

    it('должен использовать значения по умолчанию для пагинации', async () => {
      mockPrisma.track.findMany.mockResolvedValue([]);
      mockPrisma.track.count.mockResolvedValue(0);

      await service.findAll({});

      expect(mockPrisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 20,
        }),
      );
    });
  });

  describe('findOne', () => {
    it('должен вернуть трек по ID', async () => {
      const mockTrack = {
        id: 'track-1',
        title: 'Track 1',
        artist: { artistName: 'Artist' },
        album: null,
      };
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);

      const result = await service.findOne('track-1');

      expect(result).toEqual(mockTrack);
    });

    it('должен выбросить ошибку если трек не найден', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('delete', () => {
    const mockTrack = {
      id: 'track-1',
      filePath: 'tracks/test.mp3',
      coverPath: 'covers/test.jpg',
      artist: { userId: 'user-1' },
    };

    it('должен удалить трек (владелец)', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);

      await service.delete('track-1', false, 'user-1');

      expect(mockFilesService.deleteFile).toHaveBeenCalledWith(
        'tracks/test.mp3',
      );
      expect(mockFilesService.deleteFile).toHaveBeenCalledWith(
        'covers/test.jpg',
      );
      expect(mockPrisma.track.delete).toHaveBeenCalledWith({
        where: { id: 'track-1' },
      });
    });

    it('должен удалить трек (админ)', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);

      await service.delete('track-1', true);

      expect(mockPrisma.track.delete).toHaveBeenCalled();
    });

    it('должен выбросить ошибку если трек не найден', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(null);

      await expect(service.delete('nonexistent', true)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен выбросить ошибку если пользователь не владелец и не админ', async () => {
      mockPrisma.track.findUnique.mockResolvedValue(mockTrack);

      await expect(
        service.delete('track-1', false, 'other-user'),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
