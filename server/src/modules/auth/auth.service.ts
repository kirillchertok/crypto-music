import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { PlaylistsService } from '../playlists/playlists.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { User } from '@prisma/client';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import {
  InvalidCredentialsException,
  EmailAlreadyExistsException,
} from '../../common/exceptions';

export interface TokensResponse {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  tokenVersion: number;
}

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private usersService: UsersService,
    private playlistsService: PlaylistsService,
    private subscriptionsService: SubscriptionsService,
  ) {}

  async register(dto: RegisterDto): Promise<TokensResponse> {
    if (dto.email) {
      const existingUserByEmail = await this.usersService.findByEmail(
        dto.email,
      );
      if (existingUserByEmail) {
        throw new EmailAlreadyExistsException();
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.usersService.create({
      email: dto.email,
      phone: dto.phone,
      username: dto.username,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      location: dto.location,
    });

    // Автосоздание плейлиста «Любимые треки»
    await this.playlistsService.createDefaultPlaylist(user.id);

    return this.generateTokens(user);
  }

  async login(dto: LoginDto): Promise<
    TokensResponse & {
      user: {
        id: string;
        email: string | null;
        username: string;
        role: string;
        isArtist: boolean;
        avatarPath: string | null;
        firstName: string | null;
        lastName: string | null;
        location: string | null;
        phone: string | null;
      };
      subscription: {
        status: string;
        needsRenewal: boolean;
        daysLeft?: number;
      } | null;
    }
  > {
    // Пытаемся найти пользователя по email или телефону
    let user = await this.usersService.findByEmail(dto.identifier);
    if (!user) {
      user = await this.usersService.findByPhone(dto.identifier);
    }

    if (!user) {
      throw new InvalidCredentialsException();
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new InvalidCredentialsException();
    }

    const tokens = await this.generateTokens(user);

    // Проверяем подписку при входе
    const subscriptionCheck = await this.subscriptionsService.checkAndNotify(
      user.id,
    );

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        isArtist: user.isArtist,
        avatarPath: user.avatarPath?.replace(/\\/g, '/') ?? null,
        firstName: user.firstName,
        lastName: user.lastName,
        location: user.location,
        phone: user.phone,
      },
      subscription: subscriptionCheck.subscription,
    };
  }

  async refresh(user: User): Promise<TokensResponse> {
    return this.generateTokens(user);
  }

  async revokeAllTokens(userId: string): Promise<void> {
    await this.usersService.incrementTokenVersion(userId);
  }

  private async generateTokens(user: User): Promise<TokensResponse> {
    const payload: JwtPayload = {
      sub: user.id,
      tokenVersion: user.tokenVersion,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('jwt.secret') ?? '',
      expiresIn: this.configService.get<string>('jwt.accessExpiresIn') ?? '15m',
    } as Parameters<typeof this.jwtService.signAsync>[1]);

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('jwt.refreshSecret') ?? '',
      expiresIn: this.configService.get<string>('jwt.refreshExpiresIn') ?? '7d',
    } as Parameters<typeof this.jwtService.signAsync>[1]);

    return {
      accessToken,
      refreshToken,
    };
  }
}
