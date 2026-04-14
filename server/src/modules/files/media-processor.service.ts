import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import * as mm from 'music-metadata';

@Injectable()
export class MediaProcessorService {
  private readonly logger = new Logger(MediaProcessorService.name);

  /**
   * Ресайзит обложку в 2 размера (300x300 и 64x64)
   */
  async resizeCover(
    buffer: Buffer,
    destination: string,
    baseName: string,
  ): Promise<{ coverPath300: string; coverPath64: string }> {
    const output300 = `${destination}/${baseName}_300.jpg`;
    const output64 = `${destination}/${baseName}_64.jpg`;

    await Promise.all([
      sharp(buffer)
        .resize(300, 300, { fit: 'cover' })
        .jpeg({ quality: 85 })
        .toFile(output300),
      sharp(buffer)
        .resize(64, 64, { fit: 'cover' })
        .jpeg({ quality: 70 })
        .toFile(output64),
    ]);

    return {
      coverPath300: output300,
      coverPath64: output64,
    };
  }

  /**
   * Извлекает метаданные из аудиофайла
   */
  async parseAudioMetadata(filePath: string): Promise<{
    duration: number;
    title?: string;
    artist?: string;
    album?: string;
    genre?: string;
  }> {
    const metadata = await mm.parseFile(filePath, { duration: true });

    return {
      duration: Math.round(metadata.format.duration || 0),
      title: metadata.common.title,
      artist: metadata.common.artist,
      album: metadata.common.album,
      genre: metadata.common.genre?.[0],
    };
  }

  /**
   * Извлекает обложку из аудиофайла (если есть)
   */
  async extractCover(filePath: string): Promise<Buffer | null> {
    const metadata = await mm.parseFile(filePath);
    const picture = metadata.common.picture?.[0];

    if (!picture) {
      return null;
    }

    return Buffer.from(picture.data);
  }
}
