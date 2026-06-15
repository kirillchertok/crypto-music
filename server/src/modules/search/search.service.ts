import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import type { SearchType } from './dto/search.dto';

export interface SearchResult {
  tracks?: {
    id: string;
    title: string;
    artist: { artistName: string };
    playsCount: number;
    coverPath: string | null;
    duration: number;
  }[];
  artists?: {
    id: string;
    artistName: string;
    bio: string | null;
    isVerified: boolean;
    avatarPath: string | null;
  }[];
  playlists?: {
    id: string;
    title: string;
    isPublic: boolean;
    _count: { tracks: number };
  }[];
  albums?: {
    id: string;
    title: string;
    artist: { id: string; artistName: string };
    _count: { tracks: number };
    coverPath: string | null;
  }[];
}

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(
    query: string,
    type: SearchType = 'all',
    limit: number = 20,
  ): Promise<SearchResult> {
    const result: SearchResult = {};
    const searchLimit = Math.min(limit, 50);

    if (type === 'all' || type === 'tracks') {
      result.tracks = await this.prisma.track.findMany({
        where: {
          isActive: true,
          title: {
            contains: query,
            mode: 'insensitive',
          },
        },
        orderBy: { playsCount: 'desc' },
        take: searchLimit,
        select: {
          id: true,
          title: true,
          playsCount: true,
          coverPath: true,
          duration: true,
          artist: {
            select: { artistName: true },
          },
        },
      });
    }

    if (type === 'all' || type === 'artists') {
      result.artists = await this.prisma.artistProfile
        .findMany({
          where: {
            OR: [
              { artistName: { contains: query, mode: 'insensitive' } },
              { bio: { contains: query, mode: 'insensitive' } },
            ],
          },
          orderBy: { isVerified: 'desc' },
          take: searchLimit,
          select: {
            id: true,
            artistName: true,
            bio: true,
            isVerified: true,
            user: {
              select: {
                avatarPath: true,
              },
            },
          },
        })
        .then((artists) =>
          artists.map((artist) => ({
            id: artist.id,
            artistName: artist.artistName,
            bio: artist.bio,
            isVerified: artist.isVerified,
            avatarPath: artist.user?.avatarPath?.replace(/\\/g, '/') ?? null,
          })),
        );
    }

    if (type === 'all' || type === 'playlists') {
      result.playlists = await this.prisma.playlist.findMany({
        where: {
          isPublic: true,
          title: {
            contains: query,
            mode: 'insensitive',
          },
        },
        include: {
          _count: {
            select: { tracks: true },
          },
        },
        take: searchLimit,
      });
    }

    if (type === 'all' || type === 'albums') {
      result.albums = await this.prisma.album
        .findMany({
          where: {
            title: {
              contains: query,
              mode: 'insensitive',
            },
          },
          include: {
            artist: { select: { id: true, artistName: true } },
            _count: { select: { tracks: true } },
          },
          orderBy: { releaseDate: 'desc' },
          take: searchLimit,
        })
        .then((albums) =>
          albums.map((a) => ({
            ...a,
            coverPath: a.coverPath?.replace(/\\/g, '/') ?? null,
          })),
        );
    }

    return result;
  }
}
