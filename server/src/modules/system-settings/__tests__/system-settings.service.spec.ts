import { Test, TestingModule } from '@nestjs/testing';
import { SystemSettingsService } from '../system-settings.service';
import { PrismaService } from '../../../database/prisma.service';

/* eslint-disable @typescript-eslint/no-unsafe-assignment */

describe('SystemSettingsService', () => {
  let service: SystemSettingsService;

  const mockPrisma = {
    systemSettings: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SystemSettingsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<SystemSettingsService>(SystemSettingsService);
    jest.clearAllMocks();
  });

  describe('setSolRate', () => {
    it('должен создать настройку если её нет', async () => {
      mockPrisma.systemSettings.upsert.mockResolvedValue({
        key: 'sol_usd_rate',
        value: '150.5',
      });

      const result = await service.setSolRate(150.5, 'user-1');

      expect(result).toEqual({ rate: 150.5 });
      expect(mockPrisma.systemSettings.upsert).toHaveBeenCalledWith({
        where: { key: 'sol_usd_rate' },
        update: expect.objectContaining({
          value: '150.5',
          updatedBy: 'user-1',
        }),
        create: expect.objectContaining({
          key: 'sol_usd_rate',
          value: '150.5',
          updatedBy: 'user-1',
        }),
      });
    });

    it('должен обновить существующую настройку', async () => {
      mockPrisma.systemSettings.upsert.mockResolvedValue({
        key: 'sol_usd_rate',
        value: '200',
      });

      const result = await service.setSolRate(200, 'admin-1');

      expect(result.rate).toBe(200);
    });
  });

  describe('getSolRate', () => {
    it('должен вернуть курс из БД', async () => {
      mockPrisma.systemSettings.findUnique.mockResolvedValue({
        key: 'sol_usd_rate',
        value: '175.5',
      });

      const result = await service.getSolRate();

      expect(result).toBe(175.5);
    });

    it('должен вернуть значение по умолчанию если настройка не найдена', async () => {
      mockPrisma.systemSettings.findUnique.mockResolvedValue(null);

      const result = await service.getSolRate();

      expect(result).toBe(150);
    });
  });

  describe('getSubscriptionPrice', () => {
    it('должен рассчитать стоимость в SOL', async () => {
      mockPrisma.systemSettings.findUnique.mockResolvedValue({
        key: 'sol_usd_rate',
        value: '150',
      });

      const result = await service.getSubscriptionPrice();

      expect(result.usd).toBe(10);
      expect(result.rate).toBe(150);
      expect(result.sol).toBeCloseTo(0.06667, 5);
    });

    it('должен использовать дефолтный курс если настройка не найдена', async () => {
      mockPrisma.systemSettings.findUnique.mockResolvedValue(null);

      const result = await service.getSubscriptionPrice();

      expect(result.rate).toBe(150);
      expect(result.sol).toBeCloseTo(0.06667, 5);
    });
  });
});
