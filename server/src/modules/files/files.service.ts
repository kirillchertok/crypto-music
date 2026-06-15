import { Inject, Injectable, Logger } from '@nestjs/common';
import type {
  IFileStorage,
  UploadedFile,
} from './interfaces/file-storage.interface';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    @Inject('IFileStorage')
    private readonly fileStorage: IFileStorage,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Сохраняет трек (MP3)
   */
  async saveTrack(file: Express.Multer.File): Promise<string> {
    const uploadedFile: UploadedFile = {
      name: file.originalname,
      data: file.buffer,
      mimetype: file.mimetype,
    };

    return this.fileStorage.save(uploadedFile, 'tracks');
  }

  /**
   * Сохраняет обложку
   */
  async saveCover(file: Express.Multer.File): Promise<string> {
    const uploadedFile: UploadedFile = {
      name: file.originalname,
      data: file.buffer,
      mimetype: file.mimetype,
    };

    return this.fileStorage.save(uploadedFile, 'covers');
  }

  /**
   * Сохраняет аватар
   */
  async saveAvatar(file: Express.Multer.File): Promise<string> {
    const uploadedFile: UploadedFile = {
      name: file.originalname,
      data: file.buffer,
      mimetype: file.mimetype,
    };

    return this.fileStorage.save(uploadedFile, 'avatars');
  }

  /**
   * Удаляет файл
   */
  async deleteFile(filePath: string): Promise<void> {
    await this.fileStorage.delete(filePath);
  }

  /**
   * Удаляет orphaned файлы
   */
  async cleanupOrphaned(): Promise<{ count: number; files: string[] }> {
    // Собираем все пути к файлам из БД
    const [tracks, albums, users] = await Promise.all([
      this.prisma.track.findMany({
        select: { filePath: true, coverPath: true },
      }),
      this.prisma.album.findMany({ select: { coverPath: true } }),
      this.prisma.user.findMany({ select: { avatarPath: true } }),
    ]);

    const dbFilePaths = [
      ...tracks.map((t) => t.filePath).filter(Boolean),
      ...(tracks.map((t) => t.coverPath).filter(Boolean) as string[]),
      ...(albums.map((a) => a.coverPath).filter(Boolean) as string[]),
      ...(users.map((u) => u.avatarPath).filter(Boolean) as string[]),
    ] as string[];

    const orphaned = await this.fileStorage.findOrphaned(
      'uploads',
      dbFilePaths,
    );

    // Удаляем orphaned файлы
    for (const file of orphaned) {
      await this.fileStorage.delete(file);
    }

    this.logger.log(`Удалено ${orphaned.length} orphaned файлов`);

    return {
      count: orphaned.length,
      files: orphaned,
    };
  }
}
