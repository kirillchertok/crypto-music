import { Test, TestingModule } from '@nestjs/testing';
import { PlaylistsService } from '../playlists.service';
import { PrismaService } from '../../../database/prisma.service';
import { FilesService } from '../../files/files.service';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

describe('PlaylistsService', () => {
  let service: PlaylistsService;

  const mockPrisma = {
    playlist: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    playlistFavorite: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
    playlistTrack: {
      findFirst: jest.fn(),
      aggregate: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  const mockFilesService = {
    saveCover: jest.fn().mockResolvedValue('covers/playlist.jpg'),
    deleteFile: jest.fn(),
  };

  const mockUser = { id: 'user-1', username: 'testuser' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlaylistsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: FilesService, useValue: mockFilesService },
      ],
    }).compile();

    service = module.get<PlaylistsService>(PlaylistsService);
    jest.clearAllMocks();
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment */

  describe('createPlaylist', () => {
    const createDto = { title: 'My Playlist', isPublic: true };
    const mockCoverFile = { originalname: 'cover.jpg' } as Express.Multer.File;

    it('должен создать плейлист', async () => {
      mockPrisma.playlist.create.mockResolvedValue({
        id: 'playlist-1',
        title: 'My Playlist',
        userId: 'user-1',
        isPublic: true,
      });

      const result = await service.createPlaylist('user-1', createDto);

      expect(result).toHaveProperty('id', 'playlist-1');
      expect(mockPrisma.playlist.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: 'My Playlist',
            userId: 'user-1',
          }),
        }),
      );
    });

    it('должен сохранить обложку если предоставлена', async () => {
      mockPrisma.playlist.create.mockResolvedValue({ id: 'playlist-1' });

      await service.createPlaylist('user-1', createDto, mockCoverFile);

      expect(mockFilesService.saveCover).toHaveBeenCalledWith(mockCoverFile);
    });

    it('должен создать плейлист без обложки', async () => {
      mockPrisma.playlist.create.mockResolvedValue({ id: 'playlist-1' });

      await service.createPlaylist('user-1', createDto);

      expect(mockFilesService.saveCover).not.toHaveBeenCalled();
    });
  });

  describe('findMyPlaylists', () => {
    it('должен вернуть собственные плейлисты и избранные', async () => {
      mockPrisma.playlist.findMany.mockResolvedValue([
        { id: 'pl-1', title: 'My Playlist' },
      ]);
      mockPrisma.playlistFavorite.findMany.mockResolvedValue([
        {
          playlist: {
            id: 'pl-2',
            title: 'Fav Playlist',
            user: { id: 'u2', username: 'other' },
          },
        },
      ]);

      const result = await service.findMyPlaylists('user-1');

      expect(result).toHaveProperty('own');
      expect(result).toHaveProperty('favorites');
      expect(result.own).toHaveLength(1);
      expect(result.favorites).toHaveLength(1);
    });
  });

  describe('toggleFavorite', () => {
    it('должен добавить плейлист в избранное', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        userId: 'other-user',
      });
      mockPrisma.playlistFavorite.findUnique.mockResolvedValue(null);
      mockPrisma.playlistFavorite.create.mockResolvedValue({});

      const result = await service.toggleFavorite('user-1', 'playlist-1');

      expect(result.isFavorited).toBe(true);
      expect(mockPrisma.playlistFavorite.create).toHaveBeenCalled();
    });

    it('должен удалить плейлист из избранного', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        userId: 'other-user',
      });
      mockPrisma.playlistFavorite.findUnique.mockResolvedValue({ id: 'fav-1' });
      mockPrisma.playlistFavorite.delete.mockResolvedValue({});

      const result = await service.toggleFavorite('user-1', 'playlist-1');

      expect(result.isFavorited).toBe(false);
      expect(mockPrisma.playlistFavorite.delete).toHaveBeenCalled();
    });

    it('должен выбросить ошибку если плейлист не найден', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(null);

      await expect(
        service.toggleFavorite('user-1', 'nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь пытается добавить свой плейлист', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({ userId: 'user-1' });

      await expect(
        service.toggleFavorite('user-1', 'playlist-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('должен вернуть плейлист с треками', async () => {
      const mockPlaylist = {
        id: 'playlist-1',
        userId: 'user-1',
        isPublic: true,
        tracks: [],
        user: mockUser,
      };
      mockPrisma.playlist.findUnique.mockResolvedValue(mockPlaylist);

      const result = await service.findOne('playlist-1', 'user-1');

      expect(result).toEqual(mockPlaylist);
    });

    it('должен выбросить ошибку если плейлист не найден', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен разрешить доступ к публичному плейлисту', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        id: 'playlist-1',
        userId: 'other-user',
        isPublic: true,
        tracks: [],
      });

      const result = await service.findOne('playlist-1', 'user-1');

      expect(result).toHaveProperty('id');
    });

    it('должен запретить доступ к приватному плейлисту', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        id: 'playlist-1',
        userId: 'other-user',
        isPublic: false,
      });

      await expect(service.findOne('playlist-1', 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('должен разрешить доступ владельцу приватного плейлиста', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        id: 'playlist-1',
        userId: 'user-1',
        isPublic: false,
        tracks: [],
      });

      const result = await service.findOne('playlist-1', 'user-1');

      expect(result).toHaveProperty('id');
    });
  });

  describe('updatePlaylist', () => {
    const mockPlaylist = {
      id: 'pl-1',
      userId: 'user-1',
      coverPath: 'covers/old.jpg',
    };

    it('должен обновить плейлист', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(mockPlaylist);
      mockPrisma.playlist.update.mockResolvedValue({
        ...mockPlaylist,
        title: 'New Title',
      });

      const result = await service.updatePlaylist('pl-1', 'user-1', {
        title: 'New Title',
      });

      expect(result).toHaveProperty('title', 'New Title');
    });

    it('должен выбросить ошибку если плейлист не найден', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(null);

      await expect(
        service.updatePlaylist('nonexistent', 'user-1', { title: 'New' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        ...mockPlaylist,
        userId: 'other-user',
      });

      await expect(
        service.updatePlaylist('pl-1', 'user-1', { title: 'New' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('должен заменить обложку если загружена новая', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(mockPlaylist);
      mockPrisma.playlist.update.mockResolvedValue(mockPlaylist);
      const newCoverFile = { originalname: 'new.jpg' } as Express.Multer.File;

      await service.updatePlaylist('pl-1', 'user-1', {}, newCoverFile);

      expect(mockFilesService.deleteFile).toHaveBeenCalledWith(
        'covers/old.jpg',
      );
      expect(mockFilesService.saveCover).toHaveBeenCalled();
    });
  });

  describe('deletePlaylist', () => {
    const mockPlaylist = { id: 'pl-1', userId: 'user-1', isDefault: false };

    it('должен удалить плейлист', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(mockPlaylist);

      await service.deletePlaylist('pl-1', 'user-1');

      expect(mockPrisma.playlist.delete).toHaveBeenCalledWith({
        where: { id: 'pl-1' },
      });
    });

    it('должен выбросить ошибку если плейлист не найден', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(null);

      await expect(
        service.deletePlaylist('nonexistent', 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        ...mockPlaylist,
        userId: 'other-user',
      });

      await expect(service.deletePlaylist('pl-1', 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('должен выбросить ошибку если плейлист по умолчанию', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        ...mockPlaylist,
        isDefault: true,
      });

      await expect(service.deletePlaylist('pl-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('addTrack', () => {
    const mockPlaylist = { id: 'pl-1', userId: 'user-1' };

    it('должен добавить трек в плейлист', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(mockPlaylist);
      mockPrisma.playlistTrack.findFirst.mockResolvedValue(null);
      mockPrisma.playlistTrack.aggregate.mockResolvedValue({
        _max: { order: 2 },
      });
      mockPrisma.playlistTrack.create.mockResolvedValue({});

      await service.addTrack('pl-1', 'user-1', 'track-1');

      expect(mockPrisma.playlistTrack.create).toHaveBeenCalledWith({
        data: { playlistId: 'pl-1', trackId: 'track-1', order: 3 },
      });
    });

    it('должен выбросить ошибку если плейлист не найден', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(null);

      await expect(
        service.addTrack('nonexistent', 'user-1', 'track-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        ...mockPlaylist,
        userId: 'other-user',
      });

      await expect(
        service.addTrack('pl-1', 'user-1', 'track-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('должен выбросить ошибку если трек уже добавлен', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(mockPlaylist);
      mockPrisma.playlistTrack.findFirst.mockResolvedValue({ id: 'pt-1' });

      await expect(
        service.addTrack('pl-1', 'user-1', 'track-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('должен использовать order = 1 для первого трека', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(mockPlaylist);
      mockPrisma.playlistTrack.findFirst.mockResolvedValue(null);
      mockPrisma.playlistTrack.aggregate.mockResolvedValue({
        _max: { order: null },
      });
      mockPrisma.playlistTrack.create.mockResolvedValue({});

      await service.addTrack('pl-1', 'user-1', 'track-1');

      expect(mockPrisma.playlistTrack.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ order: 1 }),
        }),
      );
    });
  });

  describe('removeTrack', () => {
    const mockPlaylist = { id: 'pl-1', userId: 'user-1' };

    it('должен удалить трек из плейлиста', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(mockPlaylist);
      mockPrisma.playlistTrack.deleteMany.mockResolvedValue({ count: 1 });

      await service.removeTrack('pl-1', 'user-1', 'track-1');

      expect(mockPrisma.playlistTrack.deleteMany).toHaveBeenCalledWith({
        where: { playlistId: 'pl-1', trackId: 'track-1' },
      });
    });

    it('должен выбросить ошибку если плейлист не найден', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue(null);

      await expect(
        service.removeTrack('nonexistent', 'user-1', 'track-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('должен выбросить ошибку если пользователь не владелец', async () => {
      mockPrisma.playlist.findUnique.mockResolvedValue({
        ...mockPlaylist,
        userId: 'other-user',
      });

      await expect(
        service.removeTrack('pl-1', 'user-1', 'track-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('createDefaultPlaylist', () => {
    it('должен создать плейлист Любимые треки', async () => {
      mockPrisma.playlist.create.mockResolvedValue({
        id: 'pl-default',
        title: 'Любимые треки',
        isDefault: true,
      });

      await service.createDefaultPlaylist('user-1');

      expect(mockPrisma.playlist.create).toHaveBeenCalledWith({
        data: {
          title: 'Любимые треки',
          userId: 'user-1',
          isDefault: true,
          isPublic: false,
        },
      });
    });
  });
});
