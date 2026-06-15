import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

export interface HomeStatsDto {
  recentlyListened: any[];
  popularArtists: any[];
  popularAlbums: any[];
  recommendations: any[];
  latestTracks: any[];
}

@Injectable()
export class StatsService {
  private readonly logger = new Logger(StatsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getHomeStats(userId?: string): Promise<HomeStatsDto> {
    const [
      recentlyListened,
      popularArtists,
      popularAlbums,
      recommendations,
      latestTracks,
    ] = await Promise.all([
      this.getRecentlyListened(userId),
      this.getPopularArtists(),
      this.getPopularAlbums(),
      this.getRecommendations(userId),
      this.getLatestTracks(),
    ]);

    return {
      recentlyListened,
      popularArtists,
      popularAlbums,
      recommendations,
      latestTracks,
    };
  }

  private async getRecentlyListened(userId?: string) {
    if (!userId) return [];

    // Get listening history for user
    const listenings = await this.prisma.listening.findMany({
      where: {
        userId,
        status: 'COMPLETED',
      },
      include: {
        track: {
          select: {
            id: true,
            title: true,
            coverPath: true,
            playsCount: true,
            duration: true,
            artist: {
              select: {
                id: true,
                artistName: true,
                isVerified: true,
              },
            },
          },
        },
      },
      orderBy: {
        completedAt: 'desc',
      },
      take: 15, // Fetch slightly more to allow for unique filtering
    });

    // Filter duplicates (keep unique tracks) and limit to 10
    const uniqueTracks: any[] = [];
    const seenIds = new Set();

    for (const item of listenings) {
      if (item.track && !seenIds.has(item.track.id)) {
        seenIds.add(item.track.id);
        uniqueTracks.push(item.track);
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return uniqueTracks.slice(0, 10);
  }

  private async getPopularArtists() {
    // Group tracks by artist and sum playsCount
    const grouped = await this.prisma.track.groupBy({
      by: ['artistId'],
      _sum: {
        playsCount: true,
      },
      orderBy: {
        _sum: {
          playsCount: 'desc',
        },
      },
      take: 10,
    });

    let artists: any[] = [];

    if (grouped.length > 0) {
      const artistIds = grouped.map((g) => g.artistId);

      const foundArtists = await this.prisma.artistProfile.findMany({
        where: {
          id: { in: artistIds },
        },
        include: {
          user: {
            select: {
              avatarPath: true,
            },
          },
        },
      });

      // Re-sort to match the grouped order
      artists = foundArtists
        .sort((a, b) => {
          const idxA = artistIds.indexOf(a.id);
          const idxB = artistIds.indexOf(b.id);
          return idxA - idxB;
        })
        .map((artist) => ({
          ...artist,
          avatarPath: artist.user?.avatarPath?.replace(/\\/g, '/') ?? null,
        }));
    }

    // Если артистов с прослушиваниями меньше 10, дополняем последними зарегистрированными
    if (artists.length < 10) {
      const existingIds = artists.map((a) => a.id);
      const newArtists = await this.prisma.artistProfile.findMany({
        where: {
          id: { notIn: existingIds },
        },
        include: {
          user: {
            select: {
              avatarPath: true,
            },
          },
        },
        orderBy: {
          userId: 'desc', // Последние зарегистрированные
        },
        take: 10 - artists.length,
      });

      artists = [
        ...artists,
        ...newArtists.map((artist) => ({
          ...artist,
          avatarPath: artist.user?.avatarPath?.replace(/\\/g, '/') ?? null,
        })),
      ];
    }

    return artists;
  }

  private async getPopularAlbums() {
    // Group tracks by album (only where albumId is not null)
    const grouped = await this.prisma.track.groupBy({
      by: ['albumId'],
      _sum: {
        playsCount: true,
      },
      where: {
        albumId: { not: null },
      },
      orderBy: {
        _sum: {
          playsCount: 'desc',
        },
      },
      take: 10,
    });

    const albumIds = grouped.map((g) => g.albumId!).filter(Boolean);

    if (albumIds.length === 0) return [];

    const albums = await this.prisma.album.findMany({
      where: {
        id: { in: albumIds },
      },
      include: {
        artist: {
          select: {
            id: true,
            artistName: true,
          },
        },
      },
    });

    // Re-sort
    return albums.sort((a, b) => {
      const idxA = albumIds.indexOf(a.id);
      const idxB = albumIds.indexOf(b.id);
      return idxA - idxB;
    });
  }

  private async getRecommendations(userId?: string) {
    if (!userId) {
      // Fallback to popular tracks if no user
      return this.getLatestTracks();
    }

    // 1. Get genres from user's listening history
    const history = await this.prisma.listening.findMany({
      where: {
        userId,
        status: 'COMPLETED',
      },
      include: {
        track: {
          include: {
            genres: {
              include: {
                genre: true,
              },
            },
          },
        },
      },
    });

    // Collect genres
    const genres = new Set<string>();
    const listenedTrackIds = new Set<string>();

    for (const item of history) {
      if (item.track) {
        listenedTrackIds.add(item.track.id);
        for (const tg of item.track.genres || []) {
          if (tg.genre?.name) {
            genres.add(tg.genre.name);
          }
        }
      }
    }

    const genreNameList = Array.from(genres);

    // 2. Find tracks with similar genres that user hasn't listened to
    const recommendations = await this.prisma.track.findMany({
      where: {
        AND: [
          { id: { notIn: Array.from(listenedTrackIds) } },
          genreNameList.length > 0
            ? {
                genres: {
                  some: {
                    genre: {
                      name: { in: genreNameList },
                    },
                  },
                },
              }
            : { isActive: true },
        ],
        isActive: true,
      },
      include: {
        artist: {
          select: {
            id: true,
            artistName: true,
          },
        },
      },
      orderBy: {
        playsCount: 'desc',
      },
      take: 20,
    });

    return recommendations;
  }

  private async getLatestTracks() {
    return this.prisma.track.findMany({
      where: { isActive: true },
      include: {
        artist: {
          select: {
            id: true,
            artistName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 10,
    });
  }
}
