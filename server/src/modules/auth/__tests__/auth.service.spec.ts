import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';
import { UsersService } from '../../users/users.service';
import { PlaylistsService } from '../../playlists/playlists.service';
import { SubscriptionsService } from '../../subscriptions/subscriptions.service';
import {
  InvalidCredentialsException,
  EmailAlreadyExistsException,
} from '../../../common/exceptions';

describe('AuthService', () => {
  let service: AuthService;

  const mockUser = {
    id: 'user-1',
    email: 'test@test.ru',
    phone: null,
    username: 'testuser',
    passwordHash: 'hashed_password',
    role: 'USER',
    isArtist: false,
    isBanned: false,
    tokenVersion: 0,
    avatarPath: null,
    firstName: null,
    lastName: null,
    location: null,
    walletAddress: null,
    banReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockJwtService = {
    signAsync: jest.fn().mockResolvedValue('mock-token'),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const configMap: Record<string, string> = {
        'jwt.secret': 'test-secret',
        'jwt.accessExpiresIn': '15m',
        'jwt.refreshSecret': 'test-refresh-secret',
        'jwt.refreshExpiresIn': '7d',
      };
      return configMap[key];
    }),
  };

  const mockUsersService = {
    findByEmail: jest.fn(),
    findByPhone: jest.fn(),
    create: jest.fn(),
    incrementTokenVersion: jest.fn(),
  };

  const mockPlaylistsService = {
    createDefaultPlaylist: jest.fn(),
  };

  const mockSubscriptionsService = {
    checkAndNotify: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
        {
          provide: PlaylistsService,
          useValue: mockPlaylistsService,
        },
        {
          provide: SubscriptionsService,
          useValue: mockSubscriptionsService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerDto = {
      email: 'new@test.ru',
      username: 'newuser',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
    };

    it('должен зарегистрировать пользователя и вернуть токены', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.create.mockResolvedValue(mockUser);

      const result = await service.register(registerDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(mockUsersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: registerDto.email,
          username: registerDto.username,
        }),
      );
      expect(mockPlaylistsService.createDefaultPlaylist).toHaveBeenCalledWith(
        mockUser.id,
      );
    });

    it('должен выбросить ошибку если email уже существует', async () => {
      mockUsersService.findByEmail.mockResolvedValue(mockUser);

      await expect(service.register(registerDto)).rejects.toThrow(
        EmailAlreadyExistsException,
      );
      expect(mockUsersService.create).not.toHaveBeenCalled();
    });

    it('должен создать плейлист Любимые треки после регистрации', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.create.mockResolvedValue(mockUser);

      await service.register(registerDto);

      expect(mockPlaylistsService.createDefaultPlaylist).toHaveBeenCalledTimes(
        1,
      );
    });
  });

  describe('login', () => {
    const loginDto = {
      identifier: 'test@test.ru',
      password: 'password123',
    };

    it('должен авторизовать по email и вернуть токены с данными пользователя', async () => {
      mockUsersService.findByEmail.mockResolvedValue(mockUser);
      mockSubscriptionsService.checkAndNotify.mockResolvedValue({
        subscription: null,
      });

      jest.spyOn(require('bcrypt'), 'compare').mockResolvedValue(true); // eslint-disable-line @typescript-eslint/no-require-imports

      const result = await service.login(loginDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user).toHaveProperty('id', mockUser.id);
      expect(result.user).toHaveProperty('email', mockUser.email);
      expect(result.user).toHaveProperty('username', mockUser.username);
    });

    it('должен авторизовать по телефону если email не найден', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.findByPhone.mockResolvedValue(mockUser);
      mockSubscriptionsService.checkAndNotify.mockResolvedValue({
        subscription: null,
      });

      jest.spyOn(require('bcrypt'), 'compare').mockResolvedValue(true); // eslint-disable-line @typescript-eslint/no-require-imports

      const result = await service.login({
        ...loginDto,
        identifier: '+79991234567',
      });

      expect(result.user.id).toBe(mockUser.id);
      expect(mockUsersService.findByPhone).toHaveBeenCalledWith('+79991234567');
    });

    it('должен выбросить ошибку если пользователь не найден', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.findByPhone.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        InvalidCredentialsException,
      );
    });

    it('должен выбросить ошибку если пароль неверный', async () => {
      mockUsersService.findByEmail.mockResolvedValue(mockUser);

      jest.spyOn(require('bcrypt'), 'compare').mockResolvedValue(false); // eslint-disable-line @typescript-eslint/no-require-imports

      await expect(service.login(loginDto)).rejects.toThrow(
        InvalidCredentialsException,
      );
    });

    it('должен проверить подписку при входе', async () => {
      mockUsersService.findByEmail.mockResolvedValue(mockUser);
      mockSubscriptionsService.checkAndNotify.mockResolvedValue({
        subscription: {
          status: 'ACTIVE',
          needsRenewal: false,
          daysLeft: 5,
        },
      });

      jest.spyOn(require('bcrypt'), 'compare').mockResolvedValue(true); // eslint-disable-line @typescript-eslint/no-require-imports

      const result = await service.login(loginDto);

      expect(mockSubscriptionsService.checkAndNotify).toHaveBeenCalledWith(
        mockUser.id,
      );
      expect(result.subscription).toEqual({
        status: 'ACTIVE',
        needsRenewal: false,
        daysLeft: 5,
      });
    });
  });

  describe('refresh', () => {
    it('должен сгенерировать новые токены для пользователя', async () => {
      const result = await service.refresh(mockUser);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(mockJwtService.signAsync).toHaveBeenCalledTimes(2);
    });

    it('должен использовать текущий tokenVersion пользователя', async () => {
      await service.refresh(mockUser);

      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: mockUser.id,
          tokenVersion: mockUser.tokenVersion,
        }),
        expect.any(Object),
      );
    });
  });

  describe('revokeAllTokens', () => {
    it('должен увеличить tokenVersion пользователя', async () => {
      mockUsersService.incrementTokenVersion.mockResolvedValue(mockUser);

      await service.revokeAllTokens(mockUser.id);

      expect(mockUsersService.incrementTokenVersion).toHaveBeenCalledWith(
        mockUser.id,
      );
    });
  });

  describe('generateTokens', () => {
    it('должен создать accessToken с правильным payload', async () => {
      await service['generateTokens'](mockUser);

      expect(mockJwtService.signAsync).toHaveBeenNthCalledWith(
        1,
        { sub: mockUser.id, tokenVersion: mockUser.tokenVersion },
        expect.objectContaining({
          secret: 'test-secret',
          expiresIn: '15m',
        }),
      );
    });

    it('должен создать refreshToken с правильным payload', async () => {
      await service['generateTokens'](mockUser);

      expect(mockJwtService.signAsync).toHaveBeenNthCalledWith(
        2,
        { sub: mockUser.id, tokenVersion: mockUser.tokenVersion },
        expect.objectContaining({
          secret: 'test-refresh-secret',
          expiresIn: '7d',
        }),
      );
    });

    it('должен использовать значения по умолчанию если конфиг не задан', async () => {
      mockConfigService.get.mockReturnValue(undefined);

      await service['generateTokens'](mockUser);

      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          secret: '',
          expiresIn: '15m',
        }),
      );
    });
  });
});
