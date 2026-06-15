import { Test, TestingModule } from '@nestjs/testing';
import { SolanaVerificationService } from '../solana-verification.service';
import { PrismaService } from '../../../database/prisma.service';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';

import { PublicKey } from '@solana/web3.js';

describe('SolanaVerificationService', () => {
  let service: SolanaVerificationService;

  const mockPrisma = {
    subscription: {
      findFirst: jest.fn(),
    },
  };

  const mockConnection = {
    getTransaction: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'app.solanaRpcUrl') return 'https://api.devnet.solana.com';
      if (key === 'app.solanaCommitment') return 'confirmed';
      if (key === 'app.solanaProgramId')
        return '11111111111111111111111111111111';
      return '';
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SolanaVerificationService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<SolanaVerificationService>(SolanaVerificationService);
    // @ts-expect-error - override connection
    service.connection = mockConnection;

    jest.clearAllMocks();
  });

  describe('verifySubscriptionTransaction', () => {
    it('должен выбросить ошибку если signature уже использовался', async () => {
      mockPrisma.subscription.findFirst.mockResolvedValue({ id: 'existing' });

      await expect(
        service.verifySubscriptionTransaction('sig-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('должен выбросить ошибку если транзакция не найдена', async () => {
      mockPrisma.subscription.findFirst.mockResolvedValue(null);
      mockConnection.getTransaction.mockResolvedValue(null);

      await expect(
        service.verifySubscriptionTransaction('sig-1'),
      ).rejects.toThrow('Транзакция не найдена');
    });

    it('должен выбросить ошибку если транзакция с ошибкой', async () => {
      mockPrisma.subscription.findFirst.mockResolvedValue(null);
      mockConnection.getTransaction.mockResolvedValue({
        meta: { err: 'some error' },
      });

      await expect(
        service.verifySubscriptionTransaction('sig-1'),
      ).rejects.toThrow('Транзакция завершилась ошибкой');
    });

    it('должен вернуть true для валидной транзакции', async () => {
      mockPrisma.subscription.findFirst.mockResolvedValue(null);
      mockConnection.getTransaction.mockResolvedValue({
        transaction: {
          message: {
            accountKeys: [
              new PublicKey('11111111111111111111111111111111'),
            ],
          },
        },
        meta: { err: null },
      });

      const result = await service.verifySubscriptionTransaction('sig-valid');

      expect(result).toBe(true);
    });
  });
});
