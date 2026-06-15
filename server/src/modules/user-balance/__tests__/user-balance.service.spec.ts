import { Test, TestingModule } from '@nestjs/testing';
import { UserBalanceService } from '../user-balance.service';
import { PrismaService } from '../../../database/prisma.service';

describe('UserBalanceService', () => {
  let service: UserBalanceService;

  const mockPrisma = {
    userBalance: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserBalanceService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<UserBalanceService>(UserBalanceService);
    jest.clearAllMocks();
  });

  describe('getMyBalance', () => {
    it('должен вернуть существующий баланс пользователя', async () => {
      const mockBalance = {
        userId: 'user-1',
        totalEarned: 10,
        totalPaid: 2,
        availableBalance: 8,
      };

      mockPrisma.userBalance.findUnique.mockResolvedValue(mockBalance);

      const result = await service.getMyBalance('user-1');

      expect(result).toEqual(mockBalance);
    });

    it('должен вернуть нули если баланс ещё не создан', async () => {
      mockPrisma.userBalance.findUnique.mockResolvedValue(null);

      const result = await service.getMyBalance('user-1');

      expect(result).toEqual({
        userId: 'user-1',
        totalEarned: 0,
        totalPaid: 0,
        availableBalance: 0,
      });
    });
  });

  describe('incrementBalance', () => {
    it('должен увеличить баланс пользователя', async () => {
      mockPrisma.userBalance.upsert.mockResolvedValue({
        userId: 'user-1',
        totalEarned: 1,
        totalPaid: 0,
        availableBalance: 1,
      });

      await service.incrementBalance('user-1');

      expect(mockPrisma.userBalance.upsert).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        create: {
          userId: 'user-1',
          totalEarned: 1,
          availableBalance: 1,
        },
        update: {
          totalEarned: { increment: 1 },
          availableBalance: { increment: 1 },
        },
      });
    });
  });
});
