import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { FilesService } from '../files/files.service';
import { GenresService } from '../genres/genres.service';
import { CreateAlbumDto, UpdateAlbumDto } from './dto/album.dto';
import { MediaProcessorService } from '../files/media-processor.service';

export interface AlbumsQueryDto {
  page?: number;
  limit?: number;
  artistId?: string;
}

@Injectable()
export class AlbumsService {
  private readonly logger = new Logger(AlbumsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly filesService: FilesService,
    private readonly mediaProcessor: MediaProcessorService,
    private readonly genresService: GenresService,
  ) {}

  /**
   * Создать альбом
   */
  async createAlbum(userId: string, dto: CreateAlbumDto) {
    // Находим ArtistProfile пользователя
    const artistProfile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!artistProfile) {
      throw new ForbiddenException('У вас нет профиля артиста');
    }

    const album = await this.prisma.album.create({
      data: {
        title: dto.title,
        artistId: artistProfile.id,
      },
      include: {
        artist: {
          select: {
            id: true,
            artistName: true,
            isVerified: true,
          },
        },
      },
    });

    this.logger.log(`Альбом создан: ${album.id}`);
    return album;
  }

  /**
   * Получить список альбомов с пагинацией
   */
  async findAll(query: AlbumsQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (query.artistId) {
      where.artistId = query.artistId;
    }

    const [albums, total] = await Promise.all([
      this.prisma.album.findMany({
        where,
        skip,
        take: limit,
        include: {
          artist: {
            select: {
              id: true,
              artistName: true,
              isVerified: true,
            },
          },
          tracks: {
            orderBy: { trackOrder: 'asc' },
            select: {
              id: true,
              title: true,
              duration: true,
              playsCount: true,
            },
          },
          _count: {
            select: { tracks: true },
          },
        },
        orderBy: { releaseDate: 'desc' },
      }),
      this.prisma.album.count({ where }),
    ]);

    return {
      albums,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Получить альбом по ID с треками
   */
  async findOne(id: string) {
    const album = await this.prisma.album.findUnique({
      where: { id },
      include: {
        artist: {
          select: {
            id: true,
            artistName: true,
            bio: true,
            isVerified: true,
          },
        },
        tracks: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!album) {
      throw new NotFoundException('Альбом не найден');
    }

    return album;
  }

  /**
   * Обновить альбом
   */
  async updateAlbum(id: string, userId: string, dto: UpdateAlbumDto) {
    const album = await this.prisma.album.findUnique({
      where: { id },
      include: { artist: true },
    });

    if (!album) {
      throw new NotFoundException('Альбом не найден');
    }

    if (album.artist.userId !== userId) {
      throw new ForbiddenException(
        'У вас нет прав для редактирования этого альбома',
      );
    }

    const updated = await this.prisma.album.update({
      where: { id },
      data: dto,
      include: {
        artist: {
          select: {
            id: true,
            artistName: true,
            isVerified: true,
          },
        },
      },
    });

    this.logger.log(`Альбом обновлён: ${id}`);
    return updated;
  }

  /**
   * Добавить треки в альбом
   */
  async addTracks(albumId: string, userId: string, trackIds: string[]) {
    const album = await this.prisma.album.findUnique({
      where: { id: albumId },
      include: { artist: true },
    });

    if (!album) {
      throw new NotFoundException('Альбом не найден');
    }

    if (album.artist.userId !== userId) {
      throw new ForbiddenException(
        'У вас нет прав для редактирования этого альбома',
      );
    }

    await this.prisma.track.updateMany({
      where: {
        id: { in: trackIds },
        artistId: album.artistId,
      },
      data: {
        albumId,
      },
    });

    this.logger.log(`Добавлено ${trackIds.length} треков в альбом ${albumId}`);
  }

  /**
   * Обновить порядок треков в альбоме
   */
  async updateTracksOrder(albumId: string, userId: string, trackIds: string[]) {
    const album = await this.prisma.album.findUnique({
      where: { id: albumId },
      include: { artist: { select: { userId: true } } },
    });

    if (!album) {
      throw new NotFoundException('Альбом не найден');
    }

    if (album.artist.userId !== userId) {
      throw new ForbiddenException(
        'Только владелец альбома может менять порядок треков',
      );
    }

    // Обновляем порядок каждого трека
    await this.prisma.$transaction(
      trackIds.map((trackId, index) =>
        this.prisma.track.update({
          where: { id: trackId },
          data: { trackOrder: index },
        }),
      ),
    );

    this.logger.log(
      `Обновлён порядок ${trackIds.length} треков в альбоме ${albumId}`,
    );
  }

  /**
   * Удалить альбом (только админ или владелец)
   */
  async deleteAlbum(id: string, userId: string, isAdmin: boolean) {
    const album = await this.prisma.album.findUnique({
      where: { id },
      include: { artist: true },
    });

    if (!album) {
      throw new NotFoundException('Альбом не найден');
    }

    if (!isAdmin && album.artist.userId !== userId) {
      throw new ForbiddenException('У вас нет прав для удаления этого альбома');
    }

    // Отвязываем треки от альбома (не удаляем их)
    await this.prisma.track.updateMany({
      where: { albumId: id },
      data: { albumId: null },
    });

    await this.prisma.album.delete({
      where: { id },
    });

    this.logger.log(`Альбом удалён: ${id}`);
  }

  /**
   * Создать альбом с треками
   */
  async createAlbumWithTracks(
    userId: string,
    dto: CreateAlbumDto,
    coverFile?: Express.Multer.File,
    trackFiles?: Express.Multer.File[],
  ) {
    const artistProfile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!artistProfile) {
      throw new ForbiddenException('У вас нет профиля артиста');
    }

    // Сохраняем обложку
    let coverPath: string | null = null;
    if (coverFile) {
      coverPath = await this.filesService.saveCover(coverFile);
    }

    return this.prisma.$transaction(async (tx) => {
      // Создаём альбом
      const album = await tx.album.create({
        data: {
          title: dto.title,
          artistId: artistProfile.id,
          coverPath,
        },
      });

      // Сохраняем жанры альбома
      if (dto.genres && dto.genres.length > 0) {
        const genres = await tx.genre.findMany({
          where: { name: { in: dto.genres } },
        });
        if (genres.length > 0) {
          await tx.albumGenre.createMany({
            data: genres.map((g) => ({ albumId: album.id, genreId: g.id })),
          });
        }
      }

      // Сохраняем соавторов альбома
      if (dto.coArtistIds && dto.coArtistIds.length > 0) {
        await tx.albumCoArtist.createMany({
          data: dto.coArtistIds.map((artistId, order) => ({
            albumId: album.id,
            artistId,
            order,
          })),
        });
      }

      // Сохраняем треки
      const createdTracks: any[] = [];
      for (let i = 0; i < (trackFiles || []).length; i++) {
        const trackFile = trackFiles![i];
        const trackPath = await this.filesService.saveTrack(trackFile);

        // Парсим метаданные
        const fullPath = `uploads/${trackPath}`;
        const metadata = await this.mediaProcessor.parseAudioMetadata(fullPath);

        // Определяем название трека
        const trackTitle =
          dto.trackTitles?.[i] ||
          metadata.title ||
          trackFile.originalname.replace(/\.[^/.]+$/, '');

        const track = await tx.track.create({
          data: {
            title: trackTitle,
            artistId: artistProfile.id,
            albumId: album.id,
            duration: metadata.duration || 0,
            filePath: trackPath,
            coverPath: coverPath,
            fileSize: trackFile.size,
          },
        });

        // Сохраняем жанры трека
        if (dto.genres && dto.genres.length > 0) {
          const trackGenres = await tx.genre.findMany({
            where: { name: { in: dto.genres } },
          });
          if (trackGenres.length > 0) {
            await tx.trackGenre.createMany({
              data: trackGenres.map((g) => ({
                trackId: track.id,
                genreId: g.id,
              })),
            });
          }
        }

        createdTracks.push(track);
      }

      return { album, tracks: createdTracks };
    });
  }
}
