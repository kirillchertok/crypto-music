import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { FilesService } from '../files/files.service';
import { MediaProcessorService } from '../files/media-processor.service';
import { GenresService } from '../genres/genres.service';
import { CreateTrackDto, UpdateTrackDto } from './dto/track.dto';

export interface TrackQueryDto {
  page?: number;
  limit?: number;
  genre?: string;
  artistId?: string;
}

@Injectable()
export class TracksService {
  private readonly logger = new Logger(TracksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly filesService: FilesService,
    private readonly mediaProcessor: MediaProcessorService,
    private readonly genresService: GenresService,
  ) {}

  /**
   * Загрузка нового трека с обложкой
   */
  async createTrack(
    userId: string,
    dto: CreateTrackDto,
    trackFile: Express.Multer.File,
    coverFile: Express.Multer.File,
  ) {
    // Проверяем существование альбома если указан
    if (dto.albumId) {
      const album = await this.prisma.album.findUnique({
        where: { id: dto.albumId },
      });
      if (!album) {
        throw new NotFoundException('Альбом не найден');
      }
    }

    // Сохраняем аудиофайл
    const trackPath = await this.filesService.saveTrack(trackFile);

    try {
      // Парсим метаданные аудио
      const fullPath = `uploads/${trackPath}`;
      const metadata = await this.mediaProcessor.parseAudioMetadata(fullPath);

      // Сохраняем и ресайзим обложку
      const coverPath = await this.filesService.saveCover(coverFile);

      // Проверяем, есть ли у пользователя ArtistProfile
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { artistProfile: true },
      });

      if (!user) {
        throw new NotFoundException('Пользователь не найден');
      }

      let artistProfile = user.artistProfile;

      // Если ArtistProfile нет — создаём и ставим флаг isArtist
      if (!artistProfile) {
        artistProfile = await this.prisma.artistProfile.create({
          data: {
            userId,
            artistName: user.username,
            bio: '',
          },
        });

        await this.prisma.user.update({
          where: { id: userId },
          data: { isArtist: true },
        });

        this.logger.log(`Создан ArtistProfile для пользователя ${userId}`);
      }

      // Создаём запись трека
      const track = await this.prisma.track.create({
        data: {
          title: dto.title,
          artistId: artistProfile.id,
          albumId: dto.albumId || null,
          duration: metadata.duration,
          filePath: trackPath,
          coverPath: coverPath,
          fileSize: trackFile.size,
        },
        include: {
          artist: true,
          album: true,
        },
      });

      // Сохраняем жанры
      if (dto.genres && dto.genres.length > 0) {
        // Находим жанры по названиям
        const genres = await this.prisma.genre.findMany({
          where: {
            name: {
              in: dto.genres,
            },
          },
        });

        if (genres.length !== dto.genres.length) {
          const foundNames = genres.map((g) => g.name);
          const notFound = dto.genres.filter(
            (name) => !foundNames.includes(name),
          );
          throw new Error(`Жанры не найдены: ${notFound.join(', ')}`);
        }

        const genreIds = genres.map((g) => g.id);
        await this.genresService.setTrackGenres(track.id, genreIds);
      }

      // Сохраняем соавторов
      if (dto.coArtistIds && dto.coArtistIds.length > 0) {
        await this.genresService.setTrackCoArtists(track.id, dto.coArtistIds);
      }

      this.logger.log(`Трек создан: ${track.id}`);

      // Возвращаем с жанрами и соавторами
      const [genres, coArtists] = await Promise.all([
        this.genresService.getTrackGenres(track.id),
        this.genresService.getTrackCoArtists(track.id),
      ]);

      return { ...track, genres, coArtists };
    } catch (error) {
      // При ошибке — откатываем файлы
      await this.filesService.deleteFile(trackPath);
      throw error;
    }
  }

  /**
   * Обновить трек (только владелец-артист)
   */
  async update(
    id: string,
    userId: string,
    dto: UpdateTrackDto,
    trackFile?: Express.Multer.File,
    coverFile?: Express.Multer.File,
  ) {
    const track = await this.prisma.track.findUnique({
      where: { id },
      include: { artist: true },
    });

    if (!track) {
      throw new NotFoundException('Трек не найден');
    }

    // Проверяем, что пользователь — владелец трека
    if (track.artist.userId !== userId) {
      throw new ForbiddenException(
        'Только владелец трека может его редактировать',
      );
    }

    const updateData: Record<string, unknown> = {};

    if (dto.title) updateData.title = dto.title;
    if (dto.genre !== undefined) updateData.genre = dto.genre;
    if (dto.coArtistIds !== undefined) {
      await this.genresService.setTrackCoArtists(id, dto.coArtistIds);
    }

    // Заменяем аудиофайл если загружен новый
    if (trackFile) {
      const trackPath = await this.filesService.saveTrack(trackFile);
      const fullPath = `uploads/${trackPath}`;
      const metadata = await this.mediaProcessor.parseAudioMetadata(fullPath);
      if (metadata.duration) updateData.duration = metadata.duration;
      if (trackFile.size) updateData.fileSize = trackFile.size;

      // Удаляем старый файл
      await this.filesService.deleteFile(track.filePath);
      updateData.filePath = trackPath;
    }

    // Заменяем обложку если загружена новая
    if (coverFile) {
      const newCoverPath = await this.filesService.saveCover(coverFile);
      if (track.coverPath) {
        await this.filesService.deleteFile(track.coverPath);
      }
      updateData.coverPath = newCoverPath;
    }

    if (Object.keys(updateData).length === 0) {
      return track;
    }

    return this.prisma.track.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Получить список треков с пагинацией
   */
  async findAll(query: TrackQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { isActive: true };

    if (query.genre) {
      where.genre = { contains: query.genre, mode: 'insensitive' };
    }

    if (query.artistId) {
      where.artistId = query.artistId;
    }

    const [tracks, total] = await Promise.all([
      this.prisma.track.findMany({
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
          album: {
            select: {
              id: true,
              title: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.track.count({ where }),
    ]);

    return {
      tracks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Получить трек по ID
   */
  async findOne(id: string) {
    const track = await this.prisma.track.findUnique({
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
        album: {
          select: {
            id: true,
            title: true,
            coverPath: true,
          },
        },
      },
    });

    if (!track) {
      throw new NotFoundException('Трек не найден');
    }

    return track;
  }

  /**
   * Удалить трек (hard delete — файлы + запись из БД)
   */
  async delete(id: string, isAdmin: boolean, userId?: string) {
    const track = await this.prisma.track.findUnique({
      where: { id },
      include: { artist: true },
    });

    if (!track) {
      throw new NotFoundException('Трек не найден');
    }

    // Проверка прав: админ или владелец трека
    if (!isAdmin && track.artist.userId !== userId) {
      throw new ForbiddenException('У вас нет прав для удаления этого трека');
    }

    // Удаляем файлы
    await this.filesService.deleteFile(track.filePath);
    if (track.coverPath) {
      await this.filesService.deleteFile(track.coverPath);
    }

    // Удаляем запись из БД
    await this.prisma.track.delete({
      where: { id },
    });

    this.logger.log(`Трек удалён: ${id}`);
  }
}
