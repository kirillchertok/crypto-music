import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ForbiddenException } from '@nestjs/common';
import { RolesGuard } from '../roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  const mockReflector = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesGuard,
        {
          provide: Reflector,
          useValue: mockReflector,
        },
      ],
    }).compile();

    guard = module.get<RolesGuard>(RolesGuard);
    reflector = module.get<Reflector>(Reflector);
    jest.clearAllMocks();
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument */

  describe('canActivate', () => {
    it('должен вернуть true если нет требуемых ролей', () => {
      mockReflector.get.mockReturnValue(undefined);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: { role: 'USER' } }),
        }),
      } as any;

      const result = guard.canActivate(mockContext);

      expect(result).toBe(true);
      expect(mockReflector.get).toHaveBeenCalledWith(
        'roles',
        expect.anything(),
      );
    });

    it('должен вернуть true если роль пользователя совпадает с требуемой', () => {
      mockReflector.get.mockReturnValue(['ADMIN']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: { role: 'ADMIN' } }),
        }),
      } as any;

      const result = guard.canActivate(mockContext);

      expect(result).toBe(true);
    });

    it('должен вернуть true если роль пользователя есть в списке требуемых ролей', () => {
      mockReflector.get.mockReturnValue(['ADMIN', 'MODERATOR']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: { role: 'MODERATOR' } }),
        }),
      } as any;

      const result = guard.canActivate(mockContext);

      expect(result).toBe(true);
    });

    it('должен выбросить ForbiddenException если пользователь не авторизован', () => {
      mockReflector.get.mockReturnValue(['ADMIN']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: undefined }),
        }),
      } as any;

      expect(() => guard.canActivate(mockContext)).toThrow(ForbiddenException);
    });

    it('должен выбросить ForbiddenException если роль не совпадает', () => {
      mockReflector.get.mockReturnValue(['ADMIN']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: { role: 'USER' } }),
        }),
      } as any;

      expect(() => guard.canActivate(mockContext)).toThrow(ForbiddenException);
    });

    it('должен выбросить ForbiddenException с правильным сообщением если пользователь не авторизован', () => {
      mockReflector.get.mockReturnValue(['ADMIN']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({}),
        }),
      } as any;

      try {
        guard.canActivate(mockContext);
      } catch (error) {
        expect(error).toBeInstanceOf(ForbiddenException);
        expect((error as ForbiddenException).message).toBe(
          'Пользователь не авторизован',
        );
      }
    });

    it('должен выбросить ForbiddenException с правильным сообщением если роль не подходит', () => {
      mockReflector.get.mockReturnValue(['ADMIN']);

      const mockContext = {
        getHandler: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: { role: 'USER' } }),
        }),
      } as any;

      try {
        guard.canActivate(mockContext);
      } catch (error) {
        expect(error).toBeInstanceOf(ForbiddenException);
        expect((error as ForbiddenException).message).toBe('Доступ запрещён');
      }
    });
  });
});
