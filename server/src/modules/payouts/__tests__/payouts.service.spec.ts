import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PayoutsService } from '../payouts.service';
import { PrismaService } from '../../../database/prisma.service';
import { SolanaVerificationService } from '../../../common/services/solana-verification.service';
import { ConfigService } from '@nestjs/config';

describe('PayoutsService', () => {
  let service: PayoutsService;

  const mockPrisma = {
    userBalance: {
      findMany: jest.fn(),
    },
    payout: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockSolanaVerificationService = {
    verifyPayoutTransaction: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'app.solanaProgramId') return '11111111111111111111111111111111';
      if (key === 'app.solanaPaymentMint') return '22222222222222222222222222222222';
      if (key === 'app.solanaTreasuryWallet') return '33333333333333333333333333333333';
      return '';
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PayoutsService,
        { provide: PrismaService, useValue: mockPrisma },
        {
          provide: SolanaVerificationService,
          useValue: mockSolanaVerificationService,
        },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<PayoutsService>(PayoutsService);
    jest.clearAllMocks();
  });

  it('должен вернуть eligible пользователей', async () => {
    mockPrisma.userBalance.findMany.mockResolvedValue([{ userId: 'u1' }]);

    const result = await service.getEligibleUsers(100);

    expect(result).toEqual([{ userId: 'u1' }]);
    expect(mockPrisma.userBalance.findMany).toHaveBeenCalled();
  });

  it('должен инициировать выплату', async () => {
    mockPrisma.userBalance.findMany.mockResolvedValue([
      {
        userId: 'u1',
        availableBalance: 150,
        user: {
          id: 'u1',
          username: 'user1',
          walletAddress: 'wallet1',
        },
      },
    ]);

    const result = await service.initiate('admin-1', ['u1']);

    expect(result.programId).toBe('11111111111111111111111111111111');
    expect(result.tokenMint).toBe('22222222222222222222222222222222');
    expect(result.treasuryTokenAccount).toBe('33333333333333333333333333333333');
    expect(result.recipients).toEqual(['wallet1']);
    expect(result.amounts).toEqual([150]);
    expect(result.totalAmount).toBe(150);
  });

  it('должен выбросить ошибку если eligible пользователи не найдены', async () => {
    mockPrisma.userBalance.findMany.mockResolvedValue([]);

    await expect(service.initiate('admin-1', ['u1'])).rejects.toThrow(
      NotFoundException,
    );
  });

  it('должен выбросить ошибку если часть пользователей не подходит для выплаты', async () => {
    mockPrisma.userBalance.findMany.mockResolvedValue([
      {
        userId: 'u1',
        availableBalance: 150,
        user: {
          id: 'u1',
          username: 'user1',
          walletAddress: 'wallet1',
        },
      },
    ]);

    await expect(service.initiate('admin-1', ['u1', 'u2'])).rejects.toThrow(
      BadRequestException,
    );
  });

  it('должен подтверждать выплаты и обновлять балансы', async () => {
    const balances = [
      {
        userId: 'u1',
        availableBalance: 150,
        user: { id: 'u1' },
      },
    ];

    mockPrisma.userBalance.findMany.mockResolvedValue(balances);
    mockPrisma.$transaction.mockImplementation(async (callback: any) =>
      callback({
        payout: { create: jest.fn() },
        userBalance: { update: jest.fn() },
      }),
    );

    const initiateResult = await service.initiate('admin-1', ['u1']);
    const result = await service.confirm(
      'admin-1',
      'tx-1',
      initiateResult.payoutRequestId,
    );

    expect(mockSolanaVerificationService.verifyPayoutTransaction).toHaveBeenCalledWith(
      'tx-1',
    );
    expect(result.count).toBe(1);
  });
});
