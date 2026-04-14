import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class GenresService {
  private readonly logger = new Logger(GenresService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getAll() {
    return this.prisma.genre.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async getArtistGenres(artistId: string) {
    const relations = await this.prisma.artistGenre.findMany({
      where: { artistId },
      include: { genre: true },
    });
    return relations.map((r) => r.genre);
  }

  async setArtistGenres(artistId: string, genreIds: string[]) {
    // Удаляем старые
    await this.prisma.artistGenre.deleteMany({ where: { artistId } });
    // Добавляем новые
    if (genreIds.length > 0) {
      await this.prisma.artistGenre.createMany({
        data: genreIds.map((genreId) => ({ artistId, genreId })),
      });
    }
  }

  async getTrackGenres(trackId: string) {
    const relations = await this.prisma.trackGenre.findMany({
      where: { trackId },
      include: { genre: true },
    });
    return relations.map((r) => r.genre);
  }

  async setTrackGenres(trackId: string, genreIds: string[]) {
    await this.prisma.trackGenre.deleteMany({ where: { trackId } });
    if (genreIds.length > 0) {
      await this.prisma.trackGenre.createMany({
        data: genreIds.map((genreId) => ({ trackId, genreId })),
      });
    }
  }

  async getAlbumGenres(albumId: string) {
    const relations = await this.prisma.albumGenre.findMany({
      where: { albumId },
      include: { genre: true },
    });
    return relations.map((r) => r.genre);
  }

  async setAlbumGenres(albumId: string, genreIds: string[]) {
    await this.prisma.albumGenre.deleteMany({ where: { albumId } });
    if (genreIds.length > 0) {
      await this.prisma.albumGenre.createMany({
        data: genreIds.map((genreId) => ({ albumId, genreId })),
      });
    }
  }

  async getTrackCoArtists(trackId: string) {
    const relations = await this.prisma.trackCoArtist.findMany({
      where: { trackId },
      include: { artist: true },
      orderBy: { order: 'asc' },
    });
    return relations.map((r) => r.artist);
  }

  async setTrackCoArtists(trackId: string, artistIds: string[]) {
    await this.prisma.trackCoArtist.deleteMany({ where: { trackId } });
    if (artistIds.length > 0) {
      await this.prisma.trackCoArtist.createMany({
        data: artistIds.map((artistId, order) => ({
          trackId,
          artistId,
          order,
        })),
      });
    }
  }

  async getAlbumCoArtists(albumId: string) {
    const relations = await this.prisma.albumCoArtist.findMany({
      where: { albumId },
      include: { artist: true },
      orderBy: { order: 'asc' },
    });
    return relations.map((r) => r.artist);
  }

  async setAlbumCoArtists(albumId: string, artistIds: string[]) {
    await this.prisma.albumCoArtist.deleteMany({ where: { albumId } });
    if (artistIds.length > 0) {
      await this.prisma.albumCoArtist.createMany({
        data: artistIds.map((artistId, order) => ({
          albumId,
          artistId,
          order,
        })),
      });
    }
  }
}
