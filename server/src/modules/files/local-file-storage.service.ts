import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';
import { IFileStorage, UploadedFile } from './interfaces';

@Injectable()
export class LocalFileStorageService implements IFileStorage {
  private readonly logger = new Logger(LocalFileStorageService.name);

  async save(file: UploadedFile, destination: string): Promise<string> {
    const uploadsPath = path.join(process.cwd(), 'uploads', destination);

    await fs.mkdir(uploadsPath, { recursive: true });

    const uniqueName = `${Date.now()}-${Buffer.from(file.name, 'binary')
      .toString('utf8')
      .replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const fullPath = path.join(uploadsPath, uniqueName);

    await fs.writeFile(fullPath, file.data);

    this.logger.log(`Файл сохранён: ${fullPath}`);

    // Возвращаем путь с прямыми слешами для URL
    return path.join(destination, uniqueName).replace(/\\/g, '/');
  }

  async delete(filePath: string): Promise<void> {
    const fullPath = path.join(process.cwd(), 'uploads', filePath);

    try {
      await fs.unlink(fullPath);
      this.logger.log(`Файл удалён: ${fullPath}`);
    } catch (error) {
      this.logger.warn(`Не удалось удалить файл: ${fullPath}`, error);
    }
  }

  async exists(filePath: string): Promise<boolean> {
    const fullPath = path.join(process.cwd(), 'uploads', filePath);

    try {
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  async findOrphaned(
    uploadsPath: string,
    dbFilePaths: string[],
  ): Promise<string[]> {
    const fullUploadsPath = path.join(process.cwd(), 'uploads');
    const orphaned: string[] = [];

    const directories = ['tracks', 'covers', 'avatars'];

    for (const dir of directories) {
      const dirPath = path.join(fullUploadsPath, dir);

      try {
        const files = await fs.readdir(dirPath);

        for (const file of files) {
          const relativePath = path.join(dir, file);

          if (!dbFilePaths.includes(relativePath)) {
            orphaned.push(relativePath);
          }
        }
      } catch {
        // Директория не существует — пропускаем
        continue;
      }
    }

    return orphaned;
  }
}
