/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { GenresService } from '../genres/genres.service';

@Injectable()
export class ArtistsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly genresService: GenresService,
  ) {}

  async findByUserId(userId: string) {
    const artistProfile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!artistProfile) {
      throw new NotFoundException('Профиль артиста не найден');
    }

    return artistProfile;
  }

  async searchByName(query: string) {
    if (!query || query.length < 2) return [];
    const artists = await this.prisma.artistProfile.findMany({
      where: {
        artistName: {
          contains: query,
          mode: 'insensitive',
        },
      },
      take: 10,
      select: {
        id: true,
        artistName: true,
        isVerified: true,
      },
    });
    return artists;
  }

  async findOne(id: string) {
    const artistProfile = await this.prisma.artistProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarPath: true,
          },
        },
        balance: true,
      },
    });

    if (!artistProfile) {
      throw new NotFoundException('Артист не найден');
    }

    const genres = await this.genresService.getArtistGenres(id);

    const topTracks = await this.prisma.track.findMany({
      where: { artistId: id, isActive: true },
      orderBy: { playsCount: 'desc' },
      take: 10,
      include: {
        genres: { include: { genre: true } },
        coArtists: { include: { artist: true } },
      },
    });

    const albums = await this.prisma.album.findMany({
      where: { artistId: id },
      orderBy: { releaseDate: 'desc' },
      include: {
        genres: { include: { genre: true } },
        coArtists: { include: { artist: true } },
        _count: { select: { tracks: true } },
      },
    });

    const allTracks = await this.prisma.track.findMany({
      where: { artistId: id, isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        genres: { include: { genre: true } },
        coArtists: { include: { artist: true } },
      },
    });

    const coArtistIds = new Set<string>();
    for (const track of [...topTracks, ...allTracks]) {
      for (const co of track.coArtists) {
        coArtistIds.add(co.artistId);
      }
    }

    const recommendedArtists =
      coArtistIds.size > 0
        ? await this.prisma.artistProfile.findMany({
            where: { id: { in: Array.from(coArtistIds) } },
            take: 10,
            include: {
              genres: { include: { genre: true } },
            },
          })
        : [];

    return {
      id: artistProfile.id,
      artistName: artistProfile.artistName,
      bio: artistProfile.bio,
      isVerified: artistProfile.isVerified,
      userId: artistProfile.userId,
      username: artistProfile.user?.username ?? '',
      avatarPath: artistProfile.user?.avatarPath?.replace(/\\/g, '/') ?? null,
      genres,
      topTracks: topTracks.map((t) => this.flattenTrack(t)),
      albums: albums.map((a) => ({
        ...a,
        coverPath: a.coverPath?.replace(/\\/g, '/') ?? null,
      })),
      allTracks: allTracks.map((t) => this.flattenTrack(t)),
      recommendedArtists: recommendedArtists.map((a) => ({
        id: a.id,
        artistName: a.artistName,
        isVerified: a.isVerified,
        genres: a.genres.map((g) => g.genre),
      })),
    };
  }

  private flattenTrack(track: any) {
    return {
      id: track.id,
      title: track.title,
      duration: track.duration,
      playsCount: track.playsCount,
      coverPath: track.coverPath?.replace(/\\/g, '/') ?? null,
      filePath: track.filePath?.replace(/\\/g, '/') ?? null,
      createdAt: track.createdAt,
      genres: track.genres.map((g: any) => g.genre),
      coArtists: track.coArtists
        .filter((c: any) => c.artist)
        .map((c: any) => ({
          id: c.artist.id,
          artistName: c.artist.artistName,
        })),
    };
  }
}
