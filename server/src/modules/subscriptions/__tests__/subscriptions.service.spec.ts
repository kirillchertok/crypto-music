import { Test, TestingModule } from '@nestjs/testing';
import { SubscriptionsService } from '../subscriptions.service';
import { PrismaService } from '../../../database/prisma.service';
import { SubscriptionStatus } from '@prisma/client';

describe('SubscriptionsService', () => {
  let service: SubscriptionsService;

  const mockPrisma = {
    subscription: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<SubscriptionsService>(SubscriptionsService);
    jest.clearAllMocks();
  });

  describe('checkAndNotify', () => {
    it('должен вернуть null если подписки нет', async () => {
      mockPrisma.subscription.findUnique.mockResolvedValue(null);

      const result = await service.checkAndNotify('user-1');

      expect(result.subscription).toBeNull();
    });

    it('должен вернуть daysLeft если осталось 1-3 дня', async () => {
      const twoDaysFromNow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

      mockPrisma.subscription.findUnique.mockResolvedValue({
        userId: 'user-1',
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: twoDaysFromNow,
      });

      const result = await service.checkAndNotify('user-1');

      expect(result.subscription).toEqual({
        status: SubscriptionStatus.ACTIVE,
        needsRenewal: false,
        daysLeft: 2,
      });
    });

    it('должен обновить статус на EXPIRED если подписка истекла', async () => {
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

      mockPrisma.subscription.findUnique.mockResolvedValue({
        userId: 'user-1',
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: yesterday,
      });
      mockPrisma.subscription.update.mockResolvedValue({
        userId: 'user-1',
        status: SubscriptionStatus.EXPIRED,
        currentPeriodEnd: yesterday,
      });

      const result = await service.checkAndNotify('user-1');

      expect(result.subscription).toEqual({
        status: SubscriptionStatus.EXPIRED,
        needsRenewal: true,
      });
      expect(mockPrisma.subscription.update).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        data: { status: SubscriptionStatus.EXPIRED },
      });
    });

    it('не должен обновлять статус если уже EXPIRED', async () => {
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

      mockPrisma.subscription.findUnique.mockResolvedValue({
        userId: 'user-1',
        status: SubscriptionStatus.EXPIRED,
        currentPeriodEnd: yesterday,
      });

      const result = await service.checkAndNotify('user-1');

      expect(result.subscription).toEqual({
        status: SubscriptionStatus.EXPIRED,
        needsRenewal: true,
      });
      expect(mockPrisma.subscription.update).not.toHaveBeenCalled();
    });

    it('должен вернуть активную подписку без daysLeft если > 3 дней', async () => {
      const tenDaysFromNow = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

      mockPrisma.subscription.findUnique.mockResolvedValue({
        userId: 'user-1',
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: tenDaysFromNow,
      });

      const result = await service.checkAndNotify('user-1');

      expect(result.subscription).toEqual({
        status: SubscriptionStatus.ACTIVE,
        needsRenewal: false,
      });
    });

    it('должен вернуть daysLeft = 1 если остался 1 день', async () => {
      const oneDayFromNow = new Date(Date.now() + 1 * 24 * 60 * 60 * 1000);

      mockPrisma.subscription.findUnique.mockResolvedValue({
        userId: 'user-1',
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: oneDayFromNow,
      });

      const result = await service.checkAndNotify('user-1');

      expect(result.subscription?.daysLeft).toBe(1);
      expect(result.subscription?.needsRenewal).toBe(false);
    });

    it('должен вернуть daysLeft = 3 если осталось 3 дня', async () => {
      const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

      mockPrisma.subscription.findUnique.mockResolvedValue({
        userId: 'user-1',
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: threeDaysFromNow,
      });

      const result = await service.checkAndNotify('user-1');

      expect(result.subscription?.daysLeft).toBe(3);
      expect(result.subscription?.needsRenewal).toBe(false);
    });

    it('должен обработать подписку ровно в день истечения (daysLeft = 0)', async () => {
      const now = new Date();

      mockPrisma.subscription.findUnique.mockResolvedValue({
        userId: 'user-1',
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: now,
      });
      mockPrisma.subscription.update.mockResolvedValue({
        userId: 'user-1',
        status: SubscriptionStatus.EXPIRED,
        currentPeriodEnd: now,
      });

      const result = await service.checkAndNotify('user-1');

      expect(result.subscription?.needsRenewal).toBe(true);
      expect(result.subscription?.status).toBe(SubscriptionStatus.EXPIRED);
    });
  });

  describe('getSubscription', () => {
    it('должен вернуть подписку пользователя', async () => {
      const mockSubscription = {
        userId: 'user-1',
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: new Date(),
      };

      mockPrisma.subscription.findUnique.mockResolvedValue(mockSubscription);

      const result = await service.getSubscription('user-1');

      expect(result).toEqual(mockSubscription);
      expect(mockPrisma.subscription.findUnique).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
      });
    });

    it('должен вернуть null если подписки нет', async () => {
      mockPrisma.subscription.findUnique.mockResolvedValue(null);

      const result = await service.getSubscription('user-1');

      expect(result).toBeNull();
    });
  });
});
