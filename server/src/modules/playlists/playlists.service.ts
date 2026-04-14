import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { FilesService } from '../files/files.service';
import { CreatePlaylistDto, UpdatePlaylistDto } from './dto/playlist.dto';

@Injectable()
export class PlaylistsService {
  private readonly logger = new Logger(PlaylistsService.name);
  private readonly DEFAULT_PLAYLIST_NAME = 'Любимые треки';

  constructor(
    private readonly prisma: PrismaService,
    private readonly filesService: FilesService,
  ) {}

  /**
   * Создать плейлист
   */
  async createPlaylist(
    userId: string,
    dto: CreatePlaylistDto,
    coverFile?: Express.Multer.File,
  ) {
    let coverPath: string | null = null;

    if (coverFile) {
      coverPath = await this.filesService.saveCover(coverFile);
    }

    const playlist = await this.prisma.playlist.create({
      data: {
        title: dto.title,
        userId,
        isPublic: dto.isPublic ?? false,
        coverPath,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });

    this.logger.log(`Плейлист создан: ${playlist.id}`);
    return playlist;
  }

  /**
   * Получить плейлисты пользователя (свои + избранные)
   */
  async findMyPlaylists(userId: string) {
    const [ownPlaylists, favorites] = await Promise.all([
      this.prisma.playlist.findMany({
        where: { userId },
        include: {
          _count: { select: { tracks: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.playlistFavorite.findMany({
        where: { userId },
        include: {
          playlist: {
            include: {
              user: { select: { id: true, username: true } },
              _count: { select: { tracks: true } },
            },
          },
        },
        orderBy: { addedAt: 'desc' },
      }),
    ]);

    const favoritedPlaylists = favorites.map((f) => ({
      ...f.playlist,
      isFavorited: true,
      owner: f.playlist.user,
    }));

    return {
      own: ownPlaylists,
      favorites: favoritedPlaylists,
    };
  }

  /**
   * Добавить/удалить плейлист из избранного
   */
  async toggleFavorite(userId: string, playlistId: string) {
    // Проверяем что плейлист существует и не принадлежит пользователю
    const playlist = await this.prisma.playlist.findUnique({
      where: { id: playlistId },
      select: { userId: true },
    });

    if (!playlist) {
      throw new NotFoundException('Плейлист не найден');
    }

    if (playlist.userId === userId) {
      throw new BadRequestException(
        'Нельзя добавить свой плейлист в избранное',
      );
    }

    const existing = await this.prisma.playlistFavorite.findUnique({
      where: { userId_playlistId: { userId, playlistId } },
    });

    if (existing) {
      // Удаляем из избранного
      await this.prisma.playlistFavorite.delete({
        where: { userId_playlistId: { userId, playlistId } },
      });
      return { isFavorited: false };
    }

    // Добавляем в избранное
    await this.prisma.playlistFavorite.create({
      data: { userId, playlistId },
    });
    return { isFavorited: true };
  }

  /**
   * Проверить, добавлен ли плейлист в избранное
   */
  async isFavorite(userId: string, playlistId: string): Promise<boolean> {
    const fav = await this.prisma.playlistFavorite.findUnique({
      where: { userId_playlistId: { userId, playlistId } },
    });
    return !!fav;
  }

  /**
   * Получить плейлист по ID с треками
   */
  async findOne(id: string, userId: string) {
    const playlist = await this.prisma.playlist.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        tracks: {
          orderBy: { order: 'asc' },
          include: {
            track: {
              include: {
                artist: {
                  select: {
                    id: true,
                    artistName: true,
                    isVerified: true,
                  },
                },
                album: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!playlist) {
      throw new NotFoundException('Плейлист не найден');
    }

    // Публичные плейлисты доступны всем, приватные — только владельцу
    if (!playlist.isPublic && playlist.userId !== userId) {
      throw new ForbiddenException('Доступ запрещён');
    }

    return playlist;
  }

  /**
   * Обновить плейлист
   */
  async updatePlaylist(
    id: string,
    userId: string,
    dto: UpdatePlaylistDto,
    coverFile?: Express.Multer.File,
  ) {
    const playlist = await this.prisma.playlist.findUnique({
      where: { id },
    });

    if (!playlist) {
      throw new NotFoundException('Плейлист не найден');
    }

    if (playlist.userId !== userId) {
      throw new ForbiddenException(
        'У вас нет прав для редактирования этого плейлиста',
      );
    }

    let coverPath = playlist.coverPath;

    if (coverFile) {
      // Удаляем старую обложку
      if (playlist.coverPath) {
        await this.filesService.deleteFile(playlist.coverPath);
      }
      coverPath = await this.filesService.saveCover(coverFile);
    }

    const updated = await this.prisma.playlist.update({
      where: { id },
      data: {
        ...dto,
        coverPath,
      },
    });

    this.logger.log(`Плейлист обновлён: ${id}`);
    return updated;
  }

  /**
   * Удалить плейлист (нельзя удалить дефолтный)
   */
  async deletePlaylist(id: string, userId: string) {
    const playlist = await this.prisma.playlist.findUnique({
      where: { id },
    });

    if (!playlist) {
      throw new NotFoundException('Плейлист не найден');
    }

    if (playlist.userId !== userId) {
      throw new ForbiddenException(
        'У вас нет прав для удаления этого плейлиста',
      );
    }

    if (playlist.isDefault) {
      throw new BadRequestException('Нельзя удалить плейлист по умолчанию');
    }

    await this.prisma.playlist.delete({
      where: { id },
    });

    this.logger.log(`Плейлист удалён: ${id}`);
  }

  /**
   * Добавить трек в плейлист
   */
  async addTrack(playlistId: string, userId: string, trackId: string) {
    const playlist = await this.prisma.playlist.findUnique({
      where: { id: playlistId },
    });

    if (!playlist) {
      throw new NotFoundException('Плейлист не найден');
    }

    if (playlist.userId !== userId) {
      throw new ForbiddenException(
        'У вас нет прав для редактирования этого плейлиста',
      );
    }

    // Проверяем, есть ли уже трек в плейлисте
    const existing = await this.prisma.playlistTrack.findFirst({
      where: {
        playlistId,
        trackId,
      },
    });

    if (existing) {
      throw new BadRequestException('Трек уже добавлен в плейлист');
    }

    // Определяем следующий order
    const maxOrder = await this.prisma.playlistTrack.aggregate({
      where: { playlistId },
      _max: { order: true },
    });

    const nextOrder = (maxOrder._max.order ?? 0) + 1;

    await this.prisma.playlistTrack.create({
      data: {
        playlistId,
        trackId,
        order: nextOrder,
      },
    });

    this.logger.log(`Трек ${trackId} добавлен в плейлист ${playlistId}`);
  }

  /**
   * Удалить трек из плейлиста
   */
  async removeTrack(playlistId: string, userId: string, trackId: string) {
    const playlist = await this.prisma.playlist.findUnique({
      where: { id: playlistId },
    });

    if (!playlist) {
      throw new NotFoundException('Плейлист не найден');
    }

    if (playlist.userId !== userId) {
      throw new ForbiddenException(
        'У вас нет прав для редактирования этого плейлиста',
      );
    }

    await this.prisma.playlistTrack.deleteMany({
      where: {
        playlistId,
        trackId,
      },
    });

    this.logger.log(`Трек ${trackId} удалён из плейлиста ${playlistId}`);
  }

  /**
   * Автосоздание плейлиста «Любимые треки» при регистрации
   */
  async createDefaultPlaylist(userId: string) {
    return this.prisma.playlist.create({
      data: {
        title: this.DEFAULT_PLAYLIST_NAME,
        userId,
        isDefault: true,
        isPublic: false,
      },
    });
  }
}
