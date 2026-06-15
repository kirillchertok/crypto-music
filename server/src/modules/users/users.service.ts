import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { GenresService } from '../genres/genres.service';
import { User } from '@prisma/client';
import { ArtistNameAlreadyExistsException } from '../../common/exceptions/business.exception';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly genresService: GenresService,
  ) {}

  async create(data: {
    email?: string | null;
    phone?: string | null;
    username: string;
    passwordHash: string;
    firstName?: string | null;
    lastName?: string | null;
    location?: string | null;
  }): Promise<User> {
    return this.prisma.user.create({
      data: {
        ...data,
        email: data.email ?? null,
        phone: data.phone ?? null,
        firstName: data.firstName ?? null,
        lastName: data.lastName ?? null,
        location: data.location ?? null,
      },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findByPhone(phone: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { phone },
    });
  }

  async incrementTokenVersion(id: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        tokenVersion: { increment: 1 },
      },
    });
  }

  async updateAvatar(id: string, avatarPath: string) {
    return this.prisma.user.update({
      where: { id },
      data: { avatarPath },
      select: {
        id: true,
        email: true,
        username: true,
        avatarPath: true,
        role: true,
        isArtist: true,
      },
    });
  }

  async updateProfile(
    id: string,
    data: {
      username?: string;
      firstName?: string;
      lastName?: string;
      location?: string;
      phone?: string;
    },
  ): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        username: data.username,
        firstName: data.firstName,
        lastName: data.lastName,
        location: data.location,
        phone: data.phone,
      },
    });
  }

  async becomeArtist(
    userId: string,
    data: {
      artistName: string;
      bio: string;
      genres: string[];
      avatarPath: string;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Проверяем уникальность artistName
      const existingArtist = await tx.artistProfile.findFirst({
        where: { artistName: data.artistName },
      });
      if (existingArtist) {
        throw new ArtistNameAlreadyExistsException();
      }

      // Обновляем пользователя
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          isArtist: true,
          avatarPath: data.avatarPath,
        },
      });

      // Создаём профиль артиста
      const artistProfile = await tx.artistProfile.create({
        data: {
          userId,
          artistName: data.artistName,
          bio: data.bio,
        },
      });

      // Создаём баланс пользователя
      await tx.userBalance.create({
        data: {
          userId: artistProfile.userId,
          totalEarned: 0,
          totalPaid: 0,
          availableBalance: 0,
        },
      });

      // Сохраняем жанры через отдельный сервис
      // Находим жанры по названиям (используем tx для работы в транзакции)
      const genres = await tx.genre.findMany({
        where: {
          name: {
            in: data.genres,
          },
        },
      });

      if (genres.length !== data.genres.length) {
        const foundNames = genres.map((g) => g.name);
        const notFound = data.genres.filter(
          (name) => !foundNames.includes(name),
        );
        throw new Error(`Жанры не найдены: ${notFound.join(', ')}`);
      }

      const genreIds = genres.map((g) => g.id);

      // Привязываем жанры к артисту внутри транзакции
      await tx.artistGenre.createMany({
        data: genreIds.map((genreId) => ({
          artistId: artistProfile.id,
          genreId,
        })),
      });

      return { user: updatedUser, artistProfile };
    });
  }
}
