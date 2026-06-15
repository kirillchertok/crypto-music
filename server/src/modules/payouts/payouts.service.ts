import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { SolanaVerificationService } from '../../common/services/solana-verification.service';

type PendingPayout = {
  adminId: string;
  userIds: string[];
  createdAt: number;
};

@Injectable()
export class PayoutsService {
  private readonly pendingPayouts = new Map<string, PendingPayout>();
  private readonly pendingTtlMs = 15 * 60 * 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly solanaVerificationService: SolanaVerificationService,
    private readonly configService: ConfigService,
  ) {}

  async getEligibleUsers(minBalance: number = 10) {
    return this.prisma.userBalance.findMany({
      where: {
        availableBalance: {
          gte: minBalance,
        },
        user: {
          walletAddress: {
            not: null,
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            walletAddress: true,
          },
        },
      },
      orderBy: {
        availableBalance: 'desc',
      },
    });
  }

  async initiate(adminId: string, userIds: string[]) {
    const uniqueUserIds = Array.from(new Set(userIds));

    if (uniqueUserIds.length === 0) {
      throw new BadRequestException('Нужно выбрать хотя бы одного пользователя');
    }

    const balances = await this.prisma.userBalance.findMany({
      where: {
        userId: { in: uniqueUserIds },
        availableBalance: { gte: 10 },
        user: {
          walletAddress: {
            not: null,
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            walletAddress: true,
          },
        },
      },
    });

    if (balances.length === 0) {
      throw new NotFoundException('Подходящие пользователи для выплаты не найдены');
    }

    const foundIds = new Set(balances.map((balance) => balance.userId));
    const missingIds = uniqueUserIds.filter((id) => !foundIds.has(id));

    if (missingIds.length > 0) {
      throw new BadRequestException(
        `Некоторые пользователи не подходят для выплаты: ${missingIds.join(', ')}`,
      );
    }

    const disableOnchain = this.configService.get<boolean>('app.disableOnchain');

    let programId = this.configService.get<string>('app.solanaProgramId');
    let tokenMint = this.configService.get<string>('app.solanaPaymentMint');
    let treasuryTokenAccount = this.configService.get<string>('app.solanaTreasuryWallet');

    if ((!programId || !tokenMint || !treasuryTokenAccount) && !disableOnchain) {
      throw new BadRequestException(
        'Solana-параметры не настроены. Укажите SOLANA_PROGRAM_ID, SOLANA_PAYMENT_MINT и SOLANA_TREASURY_WALLET.',
      );
    }

    // When on-chain is disabled return mock placeholders so client can proceed
    if (disableOnchain) {
      programId = programId || 'mock_program';
      tokenMint = tokenMint || 'mock_mint';
      treasuryTokenAccount = treasuryTokenAccount || 'mock_treasury';
    }

    const payoutRequestId = randomUUID();
    this.pendingPayouts.set(payoutRequestId, {
      adminId,
      userIds: uniqueUserIds,
      createdAt: Date.now(),
    });

    return {
      payoutRequestId,
      programId,
      tokenMint,
      treasuryTokenAccount,
      recipients: balances.map((balance) => balance.user.walletAddress as string),
      amounts: balances.map((balance) => balance.availableBalance),
      payouts: balances.map((balance) => ({
        userId: balance.userId,
        username: balance.user.username,
        walletAddress: balance.user.walletAddress,
        amount: balance.availableBalance,
      })),
      totalAmount: balances.reduce(
        (sum, balance) => sum + balance.availableBalance,
        0,
      ),
      adminId,
    };
  }

  async confirm(adminId: string, txSignature: string, payoutRequestId: string) {
    const pending = this.pendingPayouts.get(payoutRequestId);
    if (!pending) {
      throw new NotFoundException('Запрос на выплату не найден или устарел');
    }

    if (pending.adminId !== adminId) {
      throw new BadRequestException(
        'Подтверждать выплату может только администратор, который её инициировал',
      );
    }

    if (Date.now() - pending.createdAt > this.pendingTtlMs) {
      this.pendingPayouts.delete(payoutRequestId);
      throw new BadRequestException('Запрос на выплату истёк, инициируйте заново');
    }

    // If a mock signature is provided by client (contract calls disabled), skip on-chain verification
    if (!txSignature.startsWith('mock_')) {
      await this.solanaVerificationService.verifyPayoutTransaction(txSignature);
    }

    const balances = await this.prisma.userBalance.findMany({
      where: {
        userId: { in: pending.userIds },
        availableBalance: {
          gte: 10,
        },
        user: {
          walletAddress: {
            not: null,
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
          },
        },
      },
    });

    const disableOnchain = this.configService.get<boolean>('app.disableOnchain');

    if (balances.length !== pending.userIds.length) {
      if (!disableOnchain) {
        this.pendingPayouts.delete(payoutRequestId);
        throw new BadRequestException(
          'Часть пользователей больше не подходит для выплаты. Инициируйте заново',
        );
      }

      // When on-chain is disabled, proceed with available balances (skip missing users)
      this.pendingPayouts.set(payoutRequestId, {
        ...pending,
        userIds: balances.map((b) => b.userId),
      });
      console.log(
        `Some users removed from payout ${payoutRequestId} because they no longer match criteria; proceeding with ${balances.length} users.`,
      );
      if (balances.length === 0) {
        // Nothing to process — delete pending and return a successful empty result
        this.pendingPayouts.delete(payoutRequestId);
        return {
          message: 'Нет пользователей, подходящих для выплаты',
          txSignature,
          payoutRequestId,
          count: 0,
        };
      }
    }

    const now = new Date();
    const periodStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      for (const balance of balances) {
        await tx.payout.create({
          data: {
            userId: balance.userId,
            adminId,
            amount: balance.availableBalance,
            listeningsCount: balance.availableBalance,
            periodStart,
            periodEnd: now,
            status: 'COMPLETED',
            txSignature,
          },
        });

        await tx.userBalance.update({
          where: { userId: balance.userId },
          data: {
            totalPaid: { increment: balance.availableBalance },
            availableBalance: { decrement: balance.availableBalance },
          },
        });
      }
    });

    this.pendingPayouts.delete(payoutRequestId);

    return {
      message: 'Выплаты подтверждены',
      txSignature,
      payoutRequestId,
      count: balances.length,
    };
  }
}
