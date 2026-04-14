import { Test, TestingModule } from '@nestjs/testing';
import { UserRateLimitGuard } from '../user-rate-limit.guard';
import { PrismaService } from '../../../database/prisma.service';
import { ForbiddenException } from '@nestjs/common';

describe('UserRateLimitGuard', () => {
  let guard: UserRateLimitGuard;

  const mockPrisma = {
    listening: {
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserRateLimitGuard,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    guard = module.get<UserRateLimitGuard>(UserRateLimitGuard);

    jest.clearAllMocks();
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument */

  it('должен разрешить если пользователь не авторизован', async () => {
    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => ({}),
      }),
    } as any;

    const result = await guard.canActivate(mockContext);

    expect(result).toBe(true);
    expect(mockPrisma.listening.count).not.toHaveBeenCalled();
  });

  it('должен разрешить если лимит не превышен', async () => {
    mockPrisma.listening.count.mockResolvedValue(30);

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'user-1' },
        }),
      }),
    } as any;

    const result = await guard.canActivate(mockContext);

    expect(result).toBe(true);
  });

  it('должен выбросить ошибку если лимит превышен (50+)', async () => {
    mockPrisma.listening.count.mockResolvedValue(51);

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'user-1' },
        }),
      }),
    } as any;

    await expect(guard.canActivate(mockContext)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('должен разрешить ровно 50 запросов', async () => {
    mockPrisma.listening.count.mockResolvedValue(49);

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'user-1' },
        }),
      }),
    } as any;

    const result = await guard.canActivate(mockContext);

    expect(result).toBe(true);
  });

  it('должен выбросить ошибку при ровно 50 запросах (boundary)', async () => {
    mockPrisma.listening.count.mockResolvedValue(50);

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'user-1' },
        }),
      }),
    } as any;

    await expect(guard.canActivate(mockContext)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('должен разрешить при 0 запросов', async () => {
    mockPrisma.listening.count.mockResolvedValue(0);

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'user-1' },
        }),
      }),
    } as any;

    const result = await guard.canActivate(mockContext);

    expect(result).toBe(true);
  });

  it('должен проверить запросы за последний час', async () => {
    mockPrisma.listening.count.mockResolvedValue(10);

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'user-1' },
        }),
      }),
    } as any;

    await guard.canActivate(mockContext);

    expect(mockPrisma.listening.count).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        startedAt: {
          gte: expect.any(Date),
        },
      },
    });
  });
});
